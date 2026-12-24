-- Run with tests/run.sh. Every check raises on failure.
\set ON_ERROR_STOP on
create schema t; grant usage on schema t to authenticated, anon;
create function t.as_user(u uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false); end $$;
create function t.ok(c boolean, msg text) returns void language plpgsql as $$ begin
  if c is not true then raise exception 'FAILED: %', msg; end if; raise notice 'ok  %', msg; end $$;
create function t.fails(q text, want text, msg text) returns void language plpgsql as $$ begin
  begin execute q; exception when others then
    if sqlerrm not like '%' || want || '%' then raise exception 'FAILED: % (got: %)', msg, sqlerrm; end if;
    raise notice 'ok  %', msg; return; end;
  raise exception 'FAILED: % (nothing was raised)', msg; end $$;
grant execute on all functions in schema t to authenticated, anon;

insert into auth.users (id, email, email_confirmed_at) values
 ('00000000-0000-0000-0000-000000000001','owner@test', now()), ('00000000-0000-0000-0000-000000000002','staff@test', now()),
 ('00000000-0000-0000-0000-00000000000a','buyer@test', now()), ('00000000-0000-0000-0000-00000000000b','fake@test', null);
insert into public.staff values ('00000000-0000-0000-0000-000000000001','owner');
\set owner '''00000000-0000-0000-0000-000000000001'''
\set staff '''00000000-0000-0000-0000-000000000002'''
\set a '''00000000-0000-0000-0000-00000000000a'''
\set b '''00000000-0000-0000-0000-00000000000b'''

select t.as_user(:owner);
select public.set_staff('Staff@test','staff');
select t.fails($$select public.set_staff('fake@test','staff')$$, 'NO_SUCH_USER', 'unconfirmed email cannot become staff');
update public.shipping_zones set fee = 60 where id = 1;
insert into public.coupons (code, kind, value) values ('HELLO10','percent',10);
select public.save_product('{"category_id":1,"name":"فستان أزرق","price":500,"images":[]}', '[{"size":"M","stock":3,"stock_was":0},{"size":"L","stock":1,"stock_was":0}]', 200) as pid \gset
select id as m from public.product_variants where product_id = :'pid' and size='M' \gset
select id as l from public.product_variants where product_id = :'pid' and size='L' \gset
select t.ok((select count(*)=1 from public.store_products where search like '%' || public.normalize_ar('أزرق') || '%'), 'arabic search ignores hamza');

-- customer
select t.as_user(:a);
select t.ok((select count(*)=0 from public.product_costs), 'customer cannot see costs');
select t.fails($$update public.store_products set price = 1$$, 'permission denied', 'customer cannot edit prices');
select t.fails($$insert into public.shop_orders (user_id, request_id, customer_name, phone, zone_id, zone_name, address, subtotal) values (auth.uid(), gen_random_uuid(), 'x','01000000000',1,'x','x',1)$$, 'permission denied', 'customer cannot write orders directly');
select t.fails(format($$select public.place_order(gen_random_uuid(), '[{"variant_id":"%s","qty":1}]','منى أحمد','01012345678',1,'شارع التحرير 5','','',1)$$, :'m'), 'PRICE_CHANGED', 'a made-up total is refused');
select t.fails(format($$select public.place_order(gen_random_uuid(), '[{"variant_id":"%s","qty":-1},{"variant_id":"%s","qty":3}]','منى أحمد','01012345678',1,'شارع التحرير 5','','',1060)$$, :'m', :'m'), 'BAD_CART', 'negative quantities are refused');
select t.fails(format($$select public.place_order(gen_random_uuid(), '[{"variant_id":"%s","qty":2}]','منى أحمد','01012345678',1,'شارع التحرير 5','','',1060)$$, :'l'), 'OUT_OF_STOCK', 'cannot oversell');
select t.ok((select stock=1 from public.product_variants where id = :'l'), 'a refused order leaves stock alone');
select public.place_order('11111111-1111-1111-1111-111111111111', format('[{"variant_id":"%s","qty":2},{"variant_id":"%s","qty":1}]', :'m', :'l')::jsonb,'منى أحمد','010 1234 5678',1,'شارع التحرير 5','','hello10',1410) as o1 \gset
select t.ok(public.place_order('11111111-1111-1111-1111-111111111111', '[]','','',1,'','','',0) = :o1, 'a retried order is not placed twice');
select t.ok((select total=1410 and discount=150 and status='new' from public.shop_orders where id = :o1), 'server total: 1500 - 150 + 60');
select t.ok((select stock=1 from public.product_variants where id = :'m'), 'stock went down');
select t.ok((select count(*)=0 from public.shop_order_item_costs), 'customer cannot see order costs');
select t.fails(format($$select public.set_order_status(%s,'delivered')$$, :o1), 'NOT_ALLOWED', 'customer cannot move an order');
select t.fails($$select public.open_period()$$, 'NOT_ALLOWED', 'customer cannot see accounts');
select t.fails($$select public.dashboard()$$, 'NOT_ALLOWED', 'customer cannot see dashboard');
select t.fails($$select private.books('-infinity','infinity')$$, 'permission denied', 'internal functions are closed');
select t.fails($$insert into public.staff values (auth.uid(),'owner')$$, 'permission denied', 'customer cannot make themselves owner');
select t.fails($$insert into storage.objects (bucket_id,name) values ('product-photos','x')$$, 'row-level security', 'customer cannot upload photos');

select t.as_user(:b);
select t.ok((select count(*)=0 from public.shop_orders) and (select count(*)=0 from public.shop_order_items), 'another customer sees nothing');
select t.fails(format($$select public.cancel_my_order(%s)$$, :o1), 'NOT_FOUND', 'another customer cannot cancel it');
select t.as_user(null);
select t.ok((select count(*)=1 from public.store_products), 'visitors can browse');
select t.fails($$select * from public.shop_orders$$, 'permission denied', 'visitors cannot read orders');
select t.fails($$select public.dashboard()$$, 'permission denied', 'visitors cannot call functions');

-- cancel gives stock and coupon use back
select t.as_user(:b);
select public.place_order(gen_random_uuid(), format('[{"variant_id":"%s","qty":1}]', :'m')::jsonb,'سارة علي','01112345678',2,'شارع الهرم 10','','HELLO10',450) as o2 \gset
select public.cancel_my_order(:o2);
select t.fails(format($$select public.cancel_my_order(%s)$$, :o2), 'TOO_LATE', 'cannot cancel twice');
select t.ok((select stock=1 from public.product_variants where id = :'m'), 'cancelling returns stock');

-- staff
select t.as_user(:staff);
select t.ok((select count(*)=2 from public.shop_orders), 'staff see all orders');
select t.ok((select count(*)=0 from public.product_costs) and (select count(*)=0 from public.cash_entries), 'staff cannot see money');
select t.fails($$select public.close_accounts(0,'')$$, 'NOT_ALLOWED', 'staff cannot close accounts');
select t.fails(format($$select public.set_order_status(%s,'delivered')$$, :o1), 'BAD_STEP', 'steps cannot be skipped');
select public.set_order_status(:o1,'confirmed'); select public.set_order_status(:o1,'shipped');
select t.ok(public.dashboard()->'week' = 'null'::jsonb, 'staff dashboard hides sales');
select t.as_user(:a);
select t.fails(format($$select public.request_return((select min(id) from public.shop_order_items where order_id=%s),1,'x')$$, :o1), 'NOT_DELIVERED', 'no return before delivery');
select t.fails(format($$select public.cancel_my_order(%s)$$, :o1), 'TOO_LATE', 'cannot cancel after shipping');
select t.as_user(:staff);
select public.set_order_status(:o1,'delivered'); select public.set_order_status(:o1,'shipped'); select public.set_order_status(:o1,'delivered');

-- stock edited while an order came in
select t.as_user(:owner);
select public.save_product(format('{"id":"%s","category_id":1,"name":"فستان أزرق","price":500}', :'pid')::jsonb, '[{"size":"M","stock":10,"stock_was":3},{"size":"L","stock":0,"stock_was":0}]', 200);
select t.ok((select stock=8 from public.product_variants where id = :'m'), 'stock edit keeps sales made meanwhile');

-- accounts: 1500 - 150 + 60 sales, 600 cost, 100 expense
insert into public.cash_entries (kind, category, amount) values ('expense','شحن',100);
select t.ok((select (x->>'profit')::numeric = 710 and (x->>'with_courier')::numeric = 1410 and (x->>'expected_cash')::numeric = -100 from public.open_period() x), 'profit counted, money still with courier');
select t.ok(public.receive_cash(array[:o1]) = 1410 and public.receive_cash(array[:o1]) = 0, 'money is received once');
select t.as_user(:a);
select id as item from public.shop_order_items where order_id = :o1 and size='M' \gset
select public.request_return(:item, 1, 'المقاس مش مناسب') as r1 \gset
select t.fails(format($$select public.request_return(%s,2,'x')$$, :item), 'BAD_QTY', 'cannot return more than bought');
select t.as_user(:owner);
select public.resolve_return(:r1, true, true);
select t.ok((select refund_amount=450 from public.shop_returns where id=:r1), 'refund takes the discount into account');
select t.ok((select (x->>'profit')::numeric = 460 and (x->>'expected_cash')::numeric = 860 from public.open_period() x), 'return lowers profit and cash');
select public.close_accounts(850, 'أول قفلة') as c1 \gset
select t.ok((select expected_cash=860 and difference=-10 from public.account_closings where id=:c1), 'closing records the shortage');
select t.fails($$delete from public.cash_entries$$, 'ACCOUNTS_CLOSED', 'closed entries cannot be removed');
select t.fails(format($$select public.set_order_status(%s,'shipped')$$, :o1), 'ACCOUNTS_CLOSED', 'closed sales cannot be undone');
select t.ok((select (x->>'profit')::numeric = 0 and (x->>'expected_cash')::numeric = 850 from public.open_period() x), 'new period opens with the counted cash');
select t.fails($$update public.account_closings set note='x'$$, 'permission denied', 'a closing cannot be edited');
insert into public.cash_entries (kind, amount, at) values ('withdrawal', 50, '2020-01-01');
select t.ok((select (x->>'withdrawals')::numeric = 50 and (x->>'profit')::numeric = 0 from public.open_period() x), 'withdrawals move cash, not profit, and cannot be backdated');
select t.ok(jsonb_array_length(public.dashboard()->'week') = 7, 'owner dashboard has 7 days');
-- deleting products
select public.save_product('{"category_id":1,"name":"تجربة","price":10,"images":["x.jpg"]}', '[{"size":"","stock":3,"stock_was":0}]', 5) as own \gset
reset role;
insert into public.store_products (category_id, name, price, images, sample) values (2, 'عيّنة', 20, '{sample/a.jpg}', true), (2, 'عيّنة اتعدّلت', 20, '{}', true);
select id as edited from public.store_products where name = 'عيّنة اتعدّلت' \gset
select t.as_user(:staff);
select t.fails(format($$select public.delete_product('%s')$$, :'own'), 'NOT_ALLOWED', 'staff cannot delete a product');
select t.as_user(:a);
select t.fails($$select public.delete_sample_products()$$, 'NOT_ALLOWED', 'a customer cannot delete products');
select t.fails($$delete from public.store_products$$, 'permission denied', 'products cannot be deleted around the function');
select t.as_user(:owner);
select public.save_product(format('{"id":"%s","category_id":2,"name":"بقت حقيقية","price":20}', :'edited')::jsonb, '[{"size":"","stock":1,"stock_was":0}]', null);
select t.ok(public.delete_sample_products() = '{sample/a.jpg}', 'cleared samples name their photos');
select t.ok(not exists (select 1 from public.store_products where sample) and exists (select 1 from public.store_products where id = :'edited') and exists (select 1 from public.store_products where id = :'pid'), 'only untouched samples are cleared');
select t.ok(public.delete_product(:'own') = '{x.jpg}', 'a deleted product names its photos');
select t.ok(not exists (select 1 from public.product_variants where product_id = :'own'), 'a deleted product takes its stock with it');
select count(*) as items from public.shop_order_items \gset
select public.delete_product(:'pid');
select t.ok((select count(*) = :items and bool_or(product_id is null) from public.shop_order_items) and (select total=1410 from public.shop_orders where id=:o1), 'past orders survive a deleted product');
select t.as_user(:a);
select public.delete_my_account();
select t.as_user(:owner);
select t.ok((select phone='' and address='' and total=1410 and user_id is null from public.shop_orders where id=:o1), 'deleting an account keeps the sale without the person');
select t.fails($$select public.delete_my_account()$$, 'NOT_ALLOWED', 'the owner account cannot be deleted from the shop');
reset role;
\echo ALL CHECKS PASSED
