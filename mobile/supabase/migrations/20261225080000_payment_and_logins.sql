-- Paying by transfer (InstaPay, Vodafone Cash), and logins that need no email message.
-- Additive: orders placed so far are cash on delivery.

-- ---------------------------------------------------------------- payment
alter table public.store_settings
  add column if not exists instapay text not null default '' check (length(instapay) <= 60),
  add column if not exists instapay_name text not null default '' check (length(instapay_name) <= 80),
  add column if not exists vodafone_cash text not null default '' check (vodafone_cash ~ '^(01[0-9]{9})?$');
alter table public.shop_orders
  add column if not exists pay_method text not null default 'cash' check (pay_method in ('cash', 'instapay', 'vodafone'));

-- place_order with the way of paying. Phones that still have the first version keep calling place_order: cash.
create or replace function public.place_order_paying(
  p_pay text, p_request_id uuid, p_items jsonb, p_name text, p_phone text, p_zone_id int, p_address text,
  p_note text, p_coupon text, p_expected_total numeric
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare s public.store_settings; before bigint; oid bigint;
begin
  select * into s from public.store_settings;
  if p_pay is null or not (p_pay = 'cash' or (p_pay = 'instapay' and s.instapay <> '') or (p_pay = 'vodafone' and s.vodafone_cash <> '')) then
    raise exception 'BAD_PAY';
  end if;
  select id into before from public.shop_orders where user_id = auth.uid() and request_id = p_request_id;
  oid := public.place_order(p_request_id, p_items, p_name, p_phone, p_zone_id, p_address, p_note, p_coupon, p_expected_total);
  if before is null then
    update public.shop_orders set pay_method = p_pay where id = oid and cash_received_at is null;
  end if;
  return oid;
end $$;

-- cash_received_at is when the money reached the owner: from the courier after delivery, or by transfer at any time.
create or replace function public.receive_cash(p_orders bigint[]) returns numeric
language plpgsql security definer set search_path = '' as $$
declare sum_total numeric; ts timestamptz;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  perform private.lock_books();
  ts := clock_timestamp();
  with paid as (
    update public.shop_orders set cash_received_at = ts
    where id = any(p_orders) and cash_received_at is null
      and (status = 'delivered' or (pay_method <> 'cash' and status in ('new', 'confirmed', 'shipped')))
    returning id, total),
  logged as (insert into public.shop_order_events (order_id, event, by_user) select id, 'cash', auth.uid() from paid)
  select coalesce(sum(total), 0) into sum_total from paid;
  return sum_total;
end $$;

-- A paid order that is cancelled or comes back is paid back: the cash drawer goes down, the profit does not change.
create or replace function private.pay_back() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not private.is_owner() then raise exception 'PAID_ORDER'; end if;
  insert into public.cash_entries (kind, category, amount, note, created_by)
  values ('withdrawal', 'رد فلوس طلب', new.total, 'طلب ' || new.id, auth.uid());
  return new;
end $$;
create or replace trigger pay_back after update of status on public.shop_orders for each row
  when (new.status in ('cancelled', 'returned') and old.status not in ('cancelled', 'returned') and new.cash_received_at is not null and new.total > 0)
  execute function private.pay_back();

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
    if (o.cash_received_at is not null and o.pay_method = 'cash') or o.delivered_at <= private.books_closed_until()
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

-- ---------------------------------------------------------------- logins
-- The project has no mail service, so nobody can be asked to prove an address by a message.
-- Staff are let in by a one-time code from the owner instead, and choose their own password with it.
create table if not exists private.staff_codes (
  email      text primary key check (email = lower(btrim(email))),
  role       text not null check (role in ('owner', 'staff')),
  code_hash  text not null,
  expires_at timestamptz not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table private.staff_codes enable row level security;
revoke all on private.staff_codes from public, anon, authenticated;

create or replace function private.code_hash(p_email text, p_code text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(lower(btrim(p_email)) || ':' || regexp_replace(upper(p_code), '[^A-Z0-9]', '', 'g'), 'sha256'), 'hex')
$$;

-- 10 letters and digits out of 32: about 50 bits, far beyond guessing in its 7 days.
create or replace function private.new_staff_code(p_email text, p_role text, p_by uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare mail text := lower(btrim(p_email)); b bytea := extensions.gen_random_bytes(10); code text := ''; r text;
begin
  if mail is null or mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'BAD_EMAIL'; end if;
  for i in 0..9 loop
    code := code || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(b, i) & 31) + 1, 1);
  end loop;
  -- For someone already on the team this is a new password, not a new role.
  select s.role into r from public.staff s join auth.users u on u.id = s.user_id where lower(u.email) = mail;
  insert into private.staff_codes (email, role, code_hash, expires_at, created_by)
  values (mail, coalesce(r, p_role), private.code_hash(mail, code), now() + interval '7 days', p_by)
  on conflict (email) do update set role = excluded.role, code_hash = excluded.code_hash,
    expires_at = excluded.expires_at, created_by = excluded.created_by, created_at = now();
  return left(code, 5) || '-' || right(code, 5);
end $$;

create or replace function public.create_staff_code(p_email text, p_role text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  return private.new_staff_code(p_email, p_role, auth.uid());
end $$;

-- Gives the calling guest an email and a password. Their orders stay with them.
create or replace function private.guest_to_login(p_uid uuid, p_mail text, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update auth.users set email = p_mail, encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)),
    email_confirmed_at = now(), is_anonymous = false, updated_at = now(),
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"provider":"email","providers":["email"]}'
  where id = p_uid and is_anonymous;
  if not found then raise exception 'NOT_ALLOWED'; end if;
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (p_uid::text, p_uid, jsonb_build_object('sub', p_uid, 'email', p_mail, 'email_verified', false, 'phone_verified', false), 'email', now(), now(), now());
end $$;

create or replace function private.check_password(p_password text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_password is null or length(p_password) < 8 or octet_length(p_password) > 72 then raise exception 'BAD_PASSWORD'; end if;
end $$;

create or replace function public.redeem_staff_code(p_email text, p_code text, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare mail text := lower(btrim(p_email)); me uuid := auth.uid(); uid uuid; k private.staff_codes;
begin
  if not exists (select 1 from auth.users where id = me and is_anonymous) then raise exception 'NOT_ALLOWED'; end if;
  perform private.check_password(p_password);
  delete from private.staff_codes where email = mail and expires_at > now() and code_hash = private.code_hash(mail, p_code) returning * into k;
  if k.email is null then raise exception 'BAD_CODE'; end if;
  select id into uid from auth.users where lower(email) = mail and not is_sso_user;
  if uid is null then
    uid := me;
    perform private.guest_to_login(me, mail, p_password);
  else
    -- Only the code's holder knows the new password; anyone signed in with the old one is out.
    update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)),
      email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = uid;
    delete from auth.sessions where user_id = uid;
  end if;
  insert into public.staff (user_id, role) values (uid, k.role) on conflict (user_id) do nothing;
end $$;

-- A customer keeps their orders under an email and a password. The email is a name to sign in with, nothing more:
-- it opens no access to anything that was not theirs already.
create or replace function public.create_my_login(p_email text, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare mail text := lower(btrim(p_email)); me uuid := auth.uid();
begin
  if not exists (select 1 from auth.users where id = me and is_anonymous) then raise exception 'NOT_ALLOWED'; end if;
  if mail is null or mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(mail) > 200 then raise exception 'BAD_EMAIL'; end if;
  perform private.check_password(p_password);
  if exists (select 1 from auth.users where lower(email) = mail) or exists (select 1 from private.staff_codes where email = mail) then
    raise exception 'EMAIL_TAKEN';
  end if;
  perform private.guest_to_login(me, mail, p_password);
end $$;

-- Since a customer's email is not proven, being on the team can no longer be given by email alone: only by a code.
create or replace function public.set_staff(p_email text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  select s.user_id into uid from public.staff s join auth.users u on u.id = s.user_id where lower(u.email) = lower(btrim(p_email));
  if uid is null then raise exception 'NO_SUCH_USER'; end if;
  if uid = auth.uid() then raise exception 'NOT_YOURSELF'; end if;
  if p_role is null then
    delete from public.staff where user_id = uid;
    delete from private.staff_codes where email = lower(btrim(p_email));
  else update public.staff set role = p_role where user_id = uid; end if;
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'place_order_paying','receive_cash','set_order_status','create_staff_code','redeem_staff_code','create_my_login','set_staff') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname in (
    'pay_back','code_hash','new_staff_code','guest_to_login','check_password') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
