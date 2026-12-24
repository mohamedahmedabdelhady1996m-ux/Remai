-- Every change to orders, stock, returns and accounts goes through these functions.
-- Prices, discounts, shipping and stock are always worked out here, never taken from the phone.

-- Products put in to show the store at work. The owner can remove them all at once; editing one makes it real.
alter table public.store_products add column if not exists sample boolean not null default false;

-- Money movements share this lock; closing the accounts takes it exclusively,
-- so no sale or expense can slip in between the count and the closing.
create or replace function private.lock_books(exclusive boolean default false) returns void
language plpgsql set search_path = '' as $$
begin
  if exclusive then perform pg_advisory_xact_lock(724100);
  else perform pg_advisory_xact_lock_shared(724100); end if;
end $$;

create or replace function private.books_closed_until() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select coalesce(max(period_end), '-infinity'::timestamptz) from public.account_closings
$$;

create or replace function private.coupon_discount(p_code text, p_subtotal numeric, p_lock boolean) returns numeric
language plpgsql security definer set search_path = '' as $$
declare c public.coupons;
begin
  if p_lock then select * into c from public.coupons where code = upper(btrim(p_code)) for update;
  else select * into c from public.coupons where code = upper(btrim(p_code)); end if;
  if c.code is null or not c.active or c.ends_at < now() or c.used >= c.max_uses then
    raise exception 'COUPON_INVALID';
  end if;
  if p_subtotal < c.min_subtotal then
    raise exception 'COUPON_MIN' using detail = c.min_subtotal::text;
  end if;
  return least(p_subtotal, case c.kind when 'percent' then round(p_subtotal * c.value / 100, 2) else c.value end);
end $$;

create or replace function public.check_coupon(p_code text, p_subtotal numeric) returns numeric
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  return private.coupon_discount(p_code, p_subtotal, false);
end $$;

create or replace function private.restock_order(p_order bigint) returns void
language sql security definer set search_path = '' as $$
  update public.product_variants v set stock = v.stock + i.qty
  from (select variant_id, sum(qty)::int qty from public.shop_order_items
        where order_id = p_order and variant_id is not null group by 1) i
  where v.id = i.variant_id
$$;

-- p_items: [{"variant_id": "...", "qty": 1}]. p_expected_total is what the customer saw;
-- if a price changed meanwhile the order is refused instead of charging something else.
create or replace function public.place_order(
  p_request_id uuid, p_items jsonb, p_name text, p_phone text, p_zone_id int, p_address text,
  p_note text, p_coupon text, p_expected_total numeric
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  z public.shipping_zones; s public.store_settings;
  oid bigint; iid bigint; r record;
  sub numeric := 0; disc numeric := 0; ship numeric; wanted int; found_n int := 0;
begin
  if uid is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  -- One order at a time per customer, so a double tap or retry returns the same order.
  perform pg_advisory_xact_lock(724200, hashtext(uid::text));
  select id into oid from public.shop_orders where user_id = uid and request_id = p_request_id;
  if oid is not null then return oid; end if;

  select * into s from public.store_settings;
  if not s.is_open then raise exception 'STORE_CLOSED'; end if;
  p_name := btrim(coalesce(p_name, '')); p_address := btrim(coalesce(p_address, ''));
  p_phone := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if length(p_name) not between 2 and 80 then raise exception 'BAD_NAME'; end if;
  if p_phone !~ '^01[0125][0-9]{8}$' then raise exception 'BAD_PHONE'; end if;
  if length(p_address) not between 8 and 400 then raise exception 'BAD_ADDRESS'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'BAD_CART';
  end if;
  select * into z from public.shipping_zones where id = p_zone_id and active;
  if z.id is null then raise exception 'BAD_ZONE'; end if;
  if (select count(*) from public.shop_orders
      where created_at > now() - interval '1 hour' and (user_id = uid or phone = p_phone)) >= 5 then
    raise exception 'TOO_MANY_ORDERS';
  end if;

  insert into public.shop_orders (user_id, request_id, customer_name, phone, zone_id, zone_name, address, note, subtotal)
  values (uid, p_request_id, p_name, p_phone, z.id, z.name, p_address, left(btrim(coalesce(p_note, '')), 300), 0)
  returning id into oid;

  select count(distinct x->>'variant_id') into wanted from jsonb_array_elements(p_items) x;
  for r in
    with cart as (
      select (x->>'variant_id')::uuid vid, sum((x->>'qty')::int)::int qty, min((x->>'qty')::int) least_qty
      from jsonb_array_elements(p_items) x group by 1)
    select v.id vid, v.stock, v.size, v.color, p.id pid, p.name, p.price, coalesce(p.images[1], '') image,
           c.qty, c.least_qty, k.cost
    from cart c join public.product_variants v on v.id = c.vid and v.active
    join public.store_products p on p.id = v.product_id and p.active
    left join public.product_costs k on k.product_id = p.id
    order by v.id for update of v
  loop
    found_n := found_n + 1;
    if r.least_qty is null or r.least_qty < 1 or r.qty > 20 then raise exception 'BAD_CART'; end if;
    if r.stock < r.qty then
      raise exception 'OUT_OF_STOCK' using detail = jsonb_build_object('name', r.name, 'left', r.stock)::text;
    end if;
    update public.product_variants set stock = stock - r.qty where id = r.vid;
    insert into public.shop_order_items (order_id, product_id, variant_id, name, size, color, image, unit_price, qty)
    values (oid, r.pid, r.vid, r.name, r.size, r.color, r.image, r.price, r.qty) returning id into iid;
    if r.cost is not null then
      insert into public.shop_order_item_costs values (iid, r.cost);
    end if;
    sub := sub + r.price * r.qty;
  end loop;
  if found_n <> wanted then raise exception 'ITEM_GONE'; end if;

  if coalesce(btrim(p_coupon), '') <> '' then
    disc := private.coupon_discount(p_coupon, sub, true);
    update public.coupons set used = used + 1 where code = upper(btrim(p_coupon));
  end if;
  ship := case when sub - disc >= s.free_shipping_over then 0 else z.fee end;
  if sub - disc + ship is distinct from p_expected_total then
    raise exception 'PRICE_CHANGED' using detail = (sub - disc + ship)::text;
  end if;
  update public.shop_orders set subtotal = sub, discount = disc, shipping_fee = ship,
    coupon_code = nullif(upper(btrim(coalesce(p_coupon, ''))), '') where id = oid;
  insert into public.shop_order_events (order_id, event, by_user) values (oid, 'new', uid);
  insert into public.customer_profiles (user_id, name, phone, zone_id, address)
  values (uid, p_name, p_phone, z.id, p_address)
  on conflict (user_id) do update set name = excluded.name, phone = excluded.phone,
    zone_id = excluded.zone_id, address = excluded.address, updated_at = now();
  return oid;
end $$;

create or replace function public.cancel_my_order(p_order bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders;
begin
  select * into o from public.shop_orders where id = p_order and user_id = auth.uid() for update;
  if o.id is null then raise exception 'NOT_FOUND'; end if;
  if o.status <> 'new' then raise exception 'TOO_LATE'; end if;
  update public.shop_orders set status = 'cancelled', closed_at = now() where id = o.id;
  perform private.restock_order(o.id);
  if o.coupon_code is not null then update public.coupons set used = greatest(used - 1, 0) where code = o.coupon_code; end if;
  insert into public.shop_order_events (order_id, event, by_user) values (o.id, 'cancelled', auth.uid());
end $$;

create or replace function public.request_return(p_item bigint, p_qty int, p_reason text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders; i public.shop_order_items; days int; rid bigint;
begin
  select * into i from public.shop_order_items where id = p_item;
  select * into o from public.shop_orders where id = i.order_id and (user_id = auth.uid() or private.is_staff()) for update;
  if o.id is null then raise exception 'NOT_FOUND'; end if;
  select return_days into days from public.store_settings;
  if o.status <> 'delivered' then raise exception 'NOT_DELIVERED'; end if;
  if not private.is_staff() and o.delivered_at < now() - make_interval(days => days) then raise exception 'RETURN_EXPIRED'; end if;
  if p_qty is null or p_qty < 1 or p_qty > i.qty - coalesce((
      select sum(qty) from public.shop_returns where item_id = i.id and status <> 'rejected'), 0) then
    raise exception 'BAD_QTY';
  end if;
  insert into public.shop_returns (order_id, item_id, user_id, qty, reason, refund_amount)
  values (o.id, i.id, o.user_id, p_qty, btrim(p_reason),
    round(i.unit_price * p_qty * (1 - o.discount / nullif(o.subtotal, 0)), 2))
  returning id into rid;
  return rid;
end $$;

-- Finished orders stay in the accounts, without the person's details.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  if private.is_staff() then raise exception 'NOT_ALLOWED'; end if;
  if exists (select 1 from public.shop_orders where user_id = uid and status in ('new','confirmed','shipped'))
     or exists (select 1 from public.shop_returns where user_id = uid and status = 'pending') then
    raise exception 'ORDER_OPEN';
  end if;
  update public.shop_orders set customer_name = 'عميلة سابقة', phone = '', address = '', note = '' where user_id = uid;
  delete from auth.users where id = uid;
end $$;

-- ---------------------------------------------------------------- staff
create or replace function public.set_order_status(p_order bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders; ts timestamptz;
begin
  if not private.is_staff() then raise exception 'NOT_ALLOWED'; end if;
  perform private.lock_books();
  ts := clock_timestamp();
  select * into o from public.shop_orders where id = p_order for update;
  if o.id is null then raise exception 'NOT_FOUND'; end if;
  if o.status = p_status then return; end if;
  if (o.status, p_status) not in (('new','confirmed'),('confirmed','shipped'),('shipped','delivered'),
      ('new','cancelled'),('confirmed','cancelled'),('shipped','returned'),
      ('confirmed','new'),('shipped','confirmed'),('delivered','shipped')) then
    raise exception 'BAD_STEP';
  end if;
  if o.status = 'delivered' then   -- undo a mistaken tap
    if o.cash_received_at is not null or o.delivered_at <= private.books_closed_until()
       or exists (select 1 from public.shop_returns where order_id = o.id) then
      raise exception 'ACCOUNTS_CLOSED';
    end if;
  end if;
  update public.shop_orders set status = p_status,
    confirmed_at = case p_status when 'new' then null when 'confirmed' then coalesce(confirmed_at, ts) else confirmed_at end,
    shipped_at   = case when p_status in ('new','confirmed') then null when p_status = 'shipped' then coalesce(shipped_at, ts) else shipped_at end,
    delivered_at = case p_status when 'delivered' then ts else null end,
    closed_at    = case when p_status in ('cancelled','returned') then ts end
  where id = o.id;
  if p_status in ('cancelled','returned') then
    perform private.restock_order(o.id);
    if o.coupon_code is not null then update public.coupons set used = greatest(used - 1, 0) where code = o.coupon_code; end if;
  end if;
  insert into public.shop_order_events (order_id, event, by_user) values (o.id, p_status, auth.uid());
end $$;

-- The courier (or customer) handed over the money for these delivered orders.
create or replace function public.receive_cash(p_orders bigint[]) returns numeric
language plpgsql security definer set search_path = '' as $$
declare sum_total numeric; ts timestamptz;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  perform private.lock_books();
  ts := clock_timestamp();
  with paid as (
    update public.shop_orders set cash_received_at = ts
    where id = any(p_orders) and status = 'delivered' and cash_received_at is null returning id, total),
  logged as (insert into public.shop_order_events (order_id, event, by_user) select id, 'cash', auth.uid() from paid)
  select coalesce(sum(total), 0) into sum_total from paid;
  return sum_total;
end $$;

create or replace function public.resolve_return(p_return bigint, p_approve boolean, p_restock boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.shop_returns;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  perform private.lock_books();
  select * into r from public.shop_returns where id = p_return for update;
  if r.id is null then raise exception 'NOT_FOUND'; end if;
  if r.status <> 'pending' then raise exception 'BAD_STEP'; end if;
  update public.shop_returns set status = case when p_approve then 'approved' else 'rejected' end,
    restocked = p_approve and p_restock, resolved_at = clock_timestamp() where id = r.id;
  if p_approve and p_restock then
    update public.product_variants v set stock = stock + r.qty
    from public.shop_order_items i where i.id = r.item_id and v.id = i.variant_id;
  end if;
end $$;

-- p_variants: [{"id": uuid|null, "size", "color", "stock", "stock_was"}]. Stock is applied as a change
-- from what the form showed, so an order placed while the form was open is not overwritten.
create or replace function public.save_product(p_product jsonb, p_variants jsonb, p_cost numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare pid uuid := nullif(p_product->>'id', '')::uuid; v jsonb; n int := 0; keep uuid[] := '{}'; vid uuid;
begin
  if not private.is_staff() then raise exception 'NOT_ALLOWED'; end if;
  if jsonb_typeof(p_variants) is distinct from 'array' or jsonb_array_length(p_variants) not between 1 and 60 then
    raise exception 'BAD_VARIANTS';
  end if;
  if pid is null then
    insert into public.store_products (category_id, name, price) values (
      (p_product->>'category_id')::bigint, btrim(p_product->>'name'), (p_product->>'price')::numeric) returning id into pid;
  end if;
  update public.store_products set
    category_id = (p_product->>'category_id')::bigint,
    name = btrim(p_product->>'name'),
    description = btrim(coalesce(p_product->>'description', '')),
    price = (p_product->>'price')::numeric,
    compare_at_price = (p_product->>'compare_at_price')::numeric,
    images = array(select jsonb_array_elements_text(coalesce(p_product->'images', '[]'))),
    featured = coalesce((p_product->>'featured')::boolean, false),
    active = coalesce((p_product->>'active')::boolean, true),
    sample = false,
    updated_at = now()
  where id = pid;
  if not found then raise exception 'NOT_FOUND'; end if;
  for v in select * from jsonb_array_elements(p_variants) loop
    n := n + 1;
    insert into public.product_variants as pv (product_id, size, color, stock, sort)
    values (pid, btrim(coalesce(v->>'size', '')), btrim(coalesce(v->>'color', '')), greatest((v->>'stock')::int, 0), n)
    on conflict (product_id, size, color) do update set sort = excluded.sort, active = true,
      stock = greatest(pv.stock + (v->>'stock')::int - coalesce((v->>'stock_was')::int, 0), 0)
    returning pv.id into vid;
    keep := keep || vid;
  end loop;
  update public.product_variants set active = false, stock = 0 where product_id = pid and id <> all(keep);
  if private.is_owner() then
    if p_cost is null then delete from public.product_costs where product_id = pid;
    else insert into public.product_costs values (pid, p_cost)
      on conflict (product_id) do update set cost = excluded.cost; end if;
  end if;
  return pid;
end $$;

-- Removes products for good. Past orders keep their own copy of the name, price and photo.
-- Answers with the photos nothing uses any more, for the app to clear from storage.
create or replace function private.remove_products(p_ids uuid[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare photos text[];
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  with gone as (delete from public.store_products where id = any(p_ids) returning images)
  select coalesce(array_agg(distinct x), '{}') into photos from gone, unnest(gone.images) x;
  return array(select x from unnest(photos) x
    where not exists (select 1 from public.shop_order_items i where i.image = x)
      and not exists (select 1 from public.store_products p where x = any(p.images)));
end $$;
create or replace function public.delete_product(p_product uuid) returns text[]
language sql security definer set search_path = '' as $$ select private.remove_products(array[p_product]) $$;
create or replace function public.delete_sample_products() returns text[]
language sql security definer set search_path = '' as $$
  select private.remove_products(array(select id from public.store_products where sample))
$$;

create or replace function public.list_staff() returns table (user_id uuid, email text, role text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, u.email::text, s.role from public.staff s join auth.users u on u.id = s.user_id
  where private.is_owner() order by s.created_at
$$;

create or replace function public.set_staff(p_email text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  -- Only an address its holder has confirmed, so nobody can register someone else's email and be let in.
  select id into uid from auth.users where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if uid is null then raise exception 'NO_SUCH_USER'; end if;
  if uid = auth.uid() then raise exception 'NOT_YOURSELF'; end if;
  if p_role is null then delete from public.staff where user_id = uid;
  else insert into public.staff (user_id, role) values (uid, p_role)
    on conflict (user_id) do update set role = excluded.role; end if;
end $$;

-- ---------------------------------------------------------------- accounts
create or replace function private.books(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = '' as $$
  with o as (select * from public.shop_orders where delivered_at > p_from and delivered_at <= p_to),
  s as (select count(*) n, coalesce(sum(subtotal),0) sub, coalesce(sum(discount),0) disc, coalesce(sum(shipping_fee),0) ship from o),
  c as (select coalesce(sum(i.qty * k.unit_cost),0) cost, coalesce(sum(i.qty),0) pieces,
               coalesce(sum(i.qty) filter (where k.item_id is null),0) uncosted
        from o join public.shop_order_items i on i.order_id = o.id left join public.shop_order_item_costs k on k.item_id = i.id),
  r as (select coalesce(sum(r.refund_amount),0) refunds, coalesce(sum(r.qty * k.unit_cost) filter (where r.restocked),0) cost_back
        from public.shop_returns r left join public.shop_order_item_costs k on k.item_id = r.item_id
        where r.status = 'approved' and r.resolved_at > p_from and r.resolved_at <= p_to),
  e as (select coalesce(sum(amount) filter (where kind='expense'),0) expenses,
               coalesce(sum(amount) filter (where kind='withdrawal'),0) withdrawals,
               coalesce(sum(amount) filter (where kind='deposit'),0) deposits
        from public.cash_entries where at > p_from and at <= p_to),
  m as (select coalesce(sum(total),0) cash_sales from public.shop_orders where cash_received_at > p_from and cash_received_at <= p_to)
  select jsonb_build_object(
    'orders', s.n, 'pieces', c.pieces, 'uncosted_pieces', c.uncosted,
    'sales', s.sub, 'discounts', s.disc, 'shipping', s.ship, 'refunds', r.refunds,
    'cost', c.cost - r.cost_back, 'expenses', e.expenses,
    'profit', s.sub - s.disc + s.ship - r.refunds - (c.cost - r.cost_back) - e.expenses,
    'cash_sales', m.cash_sales, 'withdrawals', e.withdrawals, 'deposits', e.deposits,
    'cash_change', m.cash_sales + e.deposits - e.expenses - e.withdrawals - r.refunds)
  from s, c, r, e, m
$$;

create or replace function public.finance_report(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  return private.books(p_from, p_to);
end $$;

-- Where the books stand since the last closing.
create or replace function public.open_period() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare last public.account_closings; b jsonb;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  select * into last from public.account_closings order by period_end desc limit 1;
  b := private.books(coalesce(last.period_end, '-infinity'), 'infinity');
  return b || jsonb_build_object('since', last.period_end, 'opening_cash', coalesce(last.counted_cash, 0),
    'expected_cash', coalesce(last.counted_cash, 0) + (b->>'cash_change')::numeric,
    'with_courier', (select coalesce(sum(total),0) from public.shop_orders where status = 'delivered' and cash_received_at is null));
end $$;

create or replace function public.close_accounts(p_counted numeric, p_note text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare last public.account_closings; b jsonb; ts timestamptz; start_at timestamptz; cid bigint; opening numeric;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  if p_counted is null then raise exception 'BAD_AMOUNT'; end if;
  perform private.lock_books(true);
  ts := clock_timestamp();
  select * into last from public.account_closings order by period_end desc limit 1;
  start_at := last.period_end; opening := coalesce(last.counted_cash, 0);
  b := private.books(coalesce(start_at, '-infinity'), ts);
  insert into public.account_closings (period_start, period_end, report, opening_cash, expected_cash, counted_cash, note, closed_by)
  values (coalesce(start_at, (select min(created_at) from public.shop_orders where created_at <= ts), ts), ts, b, opening,
    opening + (b->>'cash_change')::numeric, p_counted, left(coalesce(p_note, ''), 300), auth.uid())
  returning id into cid;
  return cid;
end $$;

-- Entries inside a closed period can be neither added nor removed; the time is always the server's.
create or replace function private.guard_cash_entry() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_books();
  if tg_op = 'INSERT' then new.at := clock_timestamp(); return new; end if;
  if old.at <= private.books_closed_until() then raise exception 'ACCOUNTS_CLOSED'; end if;
  return old;
end $$;
create trigger guard_cash_entry before insert or delete on public.cash_entries
  for each row execute function private.guard_cash_entry();

create or replace function public.dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; owner boolean := private.is_owner();
begin
  if not private.is_staff() then raise exception 'NOT_ALLOWED'; end if;
  return jsonb_build_object(
    'by_status', (select coalesce(jsonb_object_agg(status, n), '{}') from (
        select status, count(*) n from public.shop_orders where status in ('new','confirmed','shipped') group by 1) x),
    'pending_returns', (select count(*) from public.shop_returns where status = 'pending'),
    'low_stock', (select coalesce(jsonb_agg(x), '[]') from (
        select p.id, p.name, v.size, v.color, v.stock from public.product_variants v join public.store_products p on p.id = v.product_id
        where v.active and p.active and v.stock <= (select low_stock_at from public.store_settings) order by v.stock, p.name limit 20) x),
    'week', case when owner then (select jsonb_agg(jsonb_build_object('day', d::date, 'total', coalesce(t.total, 0), 'orders', coalesce(t.n, 0)) order by d)
        from generate_series(today - 6, today, interval '1 day') d
        left join (select (created_at at time zone 'Africa/Cairo')::date dd, sum(total) total, count(*) n from public.shop_orders
                   where status not in ('cancelled','returned') and created_at > now() - interval '8 days' group by 1) t on t.dd = d::date) end,
    'top', (select coalesce(jsonb_agg(x), '[]') from (
        select i.name, sum(i.qty) qty from public.shop_order_items i join public.shop_orders o on o.id = i.order_id
        where o.status not in ('cancelled','returned') and o.created_at > now() - interval '30 days' group by 1 order by 2 desc limit 5) x));
end $$;

-- Functions are callable only by signed-in users (guests included); each one checks the role itself.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'check_coupon','place_order','cancel_my_order','request_return','delete_my_account','set_order_status','receive_cash','resolve_return',
    'save_product','delete_product','delete_sample_products','list_staff','set_staff','finance_report','open_period','close_accounts','dashboard') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname in (
    'lock_books','books_closed_until','coupon_discount','restock_order','books','guard_cash_entry','remove_products') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
