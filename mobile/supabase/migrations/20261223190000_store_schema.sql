-- Remai mobile apps: tables, access rules and storage.
-- Additive only: the web shop's own tables (products, orders, returns, admins) are not touched.

create schema if not exists private;
grant usage on schema private to authenticated, anon;

-- Arabic-insensitive search text: أ إ آ -> ا, ة -> ه, ى -> ي, no diacritics.
create or replace function public.normalize_ar(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select translate(
    pg_catalog.regexp_replace(pg_catalog.lower(coalesce(t, '')), '[' || pg_catalog.chr(1611) || '-' || pg_catalog.chr(1618) || pg_catalog.chr(1600) || ']', '', 'g'),
    'أإآةى', 'اااهي')
$$;

-- ---------------------------------------------------------------- people
create table public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null check (role in ('owner', 'staff')),
  name       text not null default '',
  created_at timestamptz not null default now()
);

create or replace function private.staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = (select auth.uid())
$$;
create or replace function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()))
$$;
create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'owner')
$$;
revoke all on function private.staff_role(), private.is_staff(), private.is_owner() from public;
grant execute on function private.staff_role(), private.is_staff(), private.is_owner() to authenticated, anon;

create table public.customer_profiles (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name       text not null default '' check (length(name) <= 80),
  phone      text not null default '' check (length(phone) <= 20),
  zone_id    smallint,
  address    text not null default '' check (length(address) <= 400),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- store setup
create table public.store_settings (
  id                 boolean primary key default true check (id),
  is_open            boolean not null default true,
  announcement       text not null default '',
  whatsapp           text not null default '',
  return_days        int not null default 14 check (return_days between 0 and 90),
  free_shipping_over numeric(12,2) check (free_shipping_over > 0),
  low_stock_at       int not null default 3 check (low_stock_at >= 0),
  shipping_reviewed  boolean not null default false
);
insert into public.store_settings default values;

create table public.shipping_zones (
  id     smallint primary key,
  name   text not null unique,
  fee    numeric(12,2) not null default 0 check (fee >= 0),
  active boolean not null default true
);
insert into public.shipping_zones (id, name)
select n, z from unnest(array[
  'القاهرة','الجيزة','القليوبية','الإسكندرية','البحيرة','مطروح','دمياط','الدقهلية','كفر الشيخ',
  'الغربية','المنوفية','الشرقية','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء',
  'بني سويف','الفيوم','المنيا','أسيوط','الوادي الجديد','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر'
]) with ordinality as t(z, n);
alter table public.customer_profiles add foreign key (zone_id) references public.shipping_zones(id);

create table public.product_categories (
  id         bigint generated always as identity primary key,
  department text not null check (department in ('clothing', 'accessories', 'shoes_bags', 'beauty')),
  name       text not null,
  sort       int not null default 0,
  active     boolean not null default true,
  unique (department, name)
);
insert into public.product_categories (department, name, sort) values
  ('clothing','فساتين',1),('clothing','بلوزات وتيشرتات',2),('clothing','بناطيل وجينز',3),
  ('clothing','عبايات وإسدالات',4),('clothing','طرح وإيشاربات',5),('clothing','ملابس رياضية',6),
  ('clothing','ملابس نوم',7),('clothing','ملابس بنات',8),
  ('accessories','خواتم',1),('accessories','عقود',2),('accessories','أساور',3),('accessories','حلقان',4),('accessories','أطقم',5),
  ('shoes_bags','كعب',1),('shoes_bags','صنادل وفلات',2),('shoes_bags','كوتشي',3),('shoes_bags','شنط',4),
  ('beauty','عطور',1),('beauty','ميك أب',2);

create table public.store_products (
  id               uuid primary key default gen_random_uuid(),
  category_id      bigint not null references public.product_categories(id),
  name             text not null check (length(btrim(name)) between 1 and 120),
  description      text not null default '' check (length(description) <= 2000),
  price            numeric(12,2) not null check (price > 0),
  compare_at_price numeric(12,2) check (compare_at_price > price),
  images           text[] not null default '{}' check (cardinality(images) <= 8),
  featured         boolean not null default false,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  search           text generated always as (public.normalize_ar(name || ' ' || description)) stored
);
create index store_products_feed on public.store_products (active, created_at desc);
create index store_products_category on public.store_products (category_id, created_at desc) where active;

create table public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products(id) on delete cascade,
  size       text not null default '',
  color      text not null default '',
  stock      int not null default 0 check (stock >= 0),
  sort       int not null default 0,
  active     boolean not null default true,
  unique (product_id, size, color)
);

-- What a piece cost the store. Kept apart from store_products so no customer or employee can read it.
create table public.product_costs (
  product_id uuid primary key references public.store_products(id) on delete cascade,
  cost       numeric(12,2) not null check (cost >= 0)
);

create table public.coupons (
  code         text primary key check (code = upper(btrim(code)) and length(code) between 3 and 24),
  kind         text not null check (kind in ('percent', 'fixed')),
  value        numeric(12,2) not null check (value > 0),
  min_subtotal numeric(12,2) not null default 0 check (min_subtotal >= 0),
  ends_at      timestamptz,
  max_uses     int check (max_uses > 0),
  used         int not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

-- ---------------------------------------------------------------- orders
create table public.shop_orders (
  id               bigint generated always as identity (start with 2001) primary key,
  user_id          uuid references auth.users(id) on delete set null,
  request_id       uuid not null,
  status           text not null default 'new'
                   check (status in ('new','confirmed','shipped','delivered','cancelled','returned')),
  customer_name    text not null,
  phone            text not null,
  zone_id          smallint not null references public.shipping_zones(id),
  zone_name        text not null,
  address          text not null,
  note             text not null default '',
  subtotal         numeric(12,2) not null check (subtotal >= 0),
  discount         numeric(12,2) not null default 0 check (discount >= 0),
  shipping_fee     numeric(12,2) not null default 0 check (shipping_fee >= 0),
  total            numeric(12,2) generated always as (subtotal - discount + shipping_fee) stored,
  coupon_code      text,
  created_at       timestamptz not null default now(),
  confirmed_at     timestamptz,
  shipped_at       timestamptz,
  delivered_at     timestamptz,
  closed_at        timestamptz,           -- cancelled or refused at the door
  cash_received_at timestamptz,           -- when the money reached the owner
  unique (user_id, request_id)
);
create index shop_orders_status on public.shop_orders (status, created_at desc);
create index shop_orders_created on public.shop_orders (created_at desc);
create index shop_orders_phone on public.shop_orders (phone, created_at desc);
create index shop_orders_delivered on public.shop_orders (delivered_at) where delivered_at is not null;
create index shop_orders_cash on public.shop_orders (cash_received_at) where cash_received_at is not null;
create index shop_orders_zone on public.shop_orders (zone_id);

create table public.shop_order_items (
  id         bigint generated always as identity primary key,
  order_id   bigint not null references public.shop_orders(id) on delete cascade,
  product_id uuid references public.store_products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  name       text not null,
  size       text not null default '',
  color      text not null default '',
  image      text not null default '',
  unit_price numeric(12,2) not null,
  qty        int not null check (qty > 0)
);
create index shop_order_items_order on public.shop_order_items (order_id);
create index shop_order_items_product on public.shop_order_items (product_id);
create index shop_order_items_variant on public.shop_order_items (variant_id);

create table public.shop_order_item_costs (
  item_id   bigint primary key references public.shop_order_items(id) on delete cascade,
  unit_cost numeric(12,2) not null
);

create table public.shop_order_events (
  id       bigint generated always as identity primary key,
  order_id bigint not null references public.shop_orders(id) on delete cascade,
  event    text not null,
  by_user  uuid,
  at       timestamptz not null default now()
);
create index shop_order_events_order on public.shop_order_events (order_id, at);

create table public.shop_returns (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.shop_orders(id) on delete cascade,
  item_id       bigint not null references public.shop_order_items(id) on delete cascade,
  user_id       uuid references auth.users(id) on delete set null,
  qty           int not null check (qty > 0),
  reason        text not null check (length(reason) between 1 and 300),
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  refund_amount numeric(12,2) not null default 0,
  restocked     boolean not null default false,
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz
);
create index shop_returns_status on public.shop_returns (status, created_at desc);
create index shop_returns_order on public.shop_returns (order_id);
create index shop_returns_item on public.shop_returns (item_id);
create index shop_returns_user on public.shop_returns (user_id);

-- ---------------------------------------------------------------- accounts
create table public.account_closings (
  id            bigint generated always as identity primary key,
  period_start  timestamptz not null,
  period_end    timestamptz not null check (period_end >= period_start),
  report        jsonb not null,
  opening_cash  numeric(12,2) not null,
  expected_cash numeric(12,2) not null,
  counted_cash  numeric(12,2) not null,
  difference    numeric(12,2) generated always as (counted_cash - expected_cash) stored,
  note          text not null default '',
  closed_by     uuid,
  created_at    timestamptz not null default now()
);
create unique index account_closings_end on public.account_closings (period_end desc);

create table public.cash_entries (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('expense', 'withdrawal', 'deposit')),
  category   text not null default '' check (length(category) <= 60),
  amount     numeric(12,2) not null check (amount > 0),
  note       text not null default '' check (length(note) <= 300),
  at         timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index cash_entries_at on public.cash_entries (at desc);

-- ---------------------------------------------------------------- access rules
do $$
declare t text;
begin
  foreach t in array array['staff','customer_profiles','store_settings','shipping_zones','product_categories',
    'store_products','product_variants','product_costs','coupons','shop_orders','shop_order_items',
    'shop_order_item_costs','shop_order_events','shop_returns','account_closings','cash_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Catalogue: anyone reads what is on sale, staff read and edit everything.
grant select on public.store_settings, public.shipping_zones, public.product_categories,
                public.store_products, public.product_variants to anon, authenticated;
grant update on public.store_settings, public.shipping_zones to authenticated;
grant insert, update on public.product_categories to authenticated;
create policy read_all on public.store_settings for select using (true);
create policy owner_edit on public.store_settings for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
create policy read_all on public.shipping_zones for select using (true);
create policy owner_edit on public.shipping_zones for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
create policy read_all on public.product_categories for select using (true);
create policy staff_add on public.product_categories for insert to authenticated with check ((select private.is_staff()));
create policy staff_edit on public.product_categories for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy read_on_sale on public.store_products for select using (active or (select private.is_staff()));
create policy read_on_sale on public.product_variants for select using (active or (select private.is_staff()));

-- Customer data: each customer sees only their own rows.
grant select, insert, update on public.customer_profiles to authenticated;
create policy own on public.customer_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.shop_orders, public.shop_order_items, public.shop_returns to authenticated;
create policy own_or_staff on public.shop_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy own_or_staff on public.shop_order_items for select to authenticated
  using ((select private.is_staff()) or exists (
    select 1 from public.shop_orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy own_or_staff on public.shop_returns for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));

-- Back office. Orders, products, returns and closings change only through the functions in the next migration.
grant select on public.staff, public.shop_order_events, public.coupons to authenticated;
grant insert, update on public.coupons to authenticated;
create policy self_or_owner on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_owner()));
create policy staff_read on public.shop_order_events for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.coupons for select to authenticated using ((select private.is_staff()));
create policy owner_add on public.coupons for insert to authenticated with check ((select private.is_owner()));
create policy owner_edit on public.coupons for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

grant select on public.product_costs, public.shop_order_item_costs, public.account_closings to authenticated;
grant select, insert, delete on public.cash_entries to authenticated;
create policy owner_read on public.product_costs for select to authenticated using ((select private.is_owner()));
create policy owner_read on public.shop_order_item_costs for select to authenticated using ((select private.is_owner()));
create policy owner_read on public.account_closings for select to authenticated using ((select private.is_owner()));
create policy owner_read on public.cash_entries for select to authenticated using ((select private.is_owner()));
create policy owner_add on public.cash_entries for insert to authenticated
  with check ((select private.is_owner()) and created_by = (select auth.uid()));
create policy owner_delete on public.cash_entries for delete to authenticated using ((select private.is_owner()));

-- ---------------------------------------------------------------- product photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 2097152, array['image/jpeg','image/webp','image/png'])
on conflict (id) do nothing;
create policy remai_photos_add on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (select private.is_staff()));
create policy remai_photos_list on storage.objects for select to authenticated
  using (bucket_id = 'product-photos' and (select private.is_staff()));
create policy remai_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and (select private.is_staff()));

-- New orders and returns appear in the owner app the moment they are placed.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.shop_orders, public.shop_returns;
  end if;
  -- Whoever already runs the web shop's dashboard is the first owner.
  if to_regclass('public.admins') is not null then
    insert into public.staff (user_id, role) select uid, 'owner' from public.admins on conflict do nothing;
  end if;
end $$;
