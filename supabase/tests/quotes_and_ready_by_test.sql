-- Run as postgres on a test database. The fixtures are rolled back.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('d9100000-0000-0000-0000-000000000001', 'quotes-owner@example.invalid', '{"signup_as":"seller"}'),
  ('d9100000-0000-0000-0000-000000000002', 'quotes-buyer@example.invalid', '{}'),
  ('d9100000-0000-0000-0000-000000000003', 'quotes-outsider@example.invalid', '{"signup_as":"seller"}');
insert into public.categories (slug, name) values ('quotes-regression-category', 'Quotes regression category');
insert into public.businesses (id, owner_id, slug, name, status, category_id, pickup_available, lat, lng)
select 'd9200000-0000-0000-0000-000000000001', 'd9100000-0000-0000-0000-000000000001',
  'quotes-regression-shop', 'Quotes regression shop', 'approved', id, true, 19.1, 72.8
from public.categories where slug = 'quotes-regression-category';
insert into public.products (id, business_id, name, price_paise, is_active, available_today) values
  ('d9300000-0000-0000-0000-000000000001', 'd9200000-0000-0000-0000-000000000001', 'Quotes fixture A', 20000, true, true),
  ('d9300000-0000-0000-0000-000000000002', 'd9200000-0000-0000-0000-000000000001', 'Quotes fixture B', 30000, true, false),
  ('d9300000-0000-0000-0000-000000000003', 'd9200000-0000-0000-0000-000000000001', 'Quotes fixture hidden', 10000, false, true);

set local role authenticated;
set local request.jwt.claim.sub = 'd9100000-0000-0000-0000-000000000001';
insert into public.business_preparation (business_id, lead_days) values ('d9200000-0000-0000-0000-000000000001', 2);
set local role anon;
do $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  category text := 'quotes-regression-category';
  expected uuid := 'd9300000-0000-0000-0000-000000000001';
begin
  if exists (select 1 from public.search_ready_products(today + 1, p_category => category)) then
    raise exception 'Lead time must exclude early results';
  end if;
  if (select id from public.search_ready_products(today + 2, p_category => category,
      p_lat => 19.1, p_lng => 72.8, p_radius_km => 1, p_min_price_paise => 15000,
      p_max_price_paise => 25000, p_sort => 'price_asc', p_limit => 1)) is distinct from expected then
    raise exception 'Expected date, category, location and price filters to apply together';
  end if;
  if (select id from public.search_ready_products(today + 2, p_category => category,
      p_sort => 'price_asc', p_limit => 1, p_offset => 1)) is distinct from 'd9300000-0000-0000-0000-000000000002'::uuid then
    raise exception 'Expected inactive products excluded before paging';
  end if;
  if exists (select 1 from public.search_ready_products(today + 2, p_category => category,
      p_lat => 28.6, p_lng => 77.2, p_radius_km => 1)) then
    raise exception 'Search must exclude distant products';
  end if;
  begin
    perform public.request_enquiry_quote(gen_random_uuid(), expected, expected, today + 2, 2, 'pickup');
    raise exception 'Anonymous caller was allowed to request a quote';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS public search honours date, category, distance, price, active listings and pagination';
end $$;

set local role authenticated;
update public.business_preparation set lead_days = 0 where business_id = 'd9200000-0000-0000-0000-000000000001';
set local role anon;
do $$
begin
  if (select count(*) from public.search_ready_products((now() at time zone 'Asia/Kolkata')::date,
     p_category => 'quotes-regression-category')) <> 1 then
    raise exception 'Same-day search must require the available-today listing flag';
  end if;
  raise notice 'PASS same-day eligibility and anonymous quote denial';
end $$;

set local role authenticated;
set local request.jwt.claim.sub = 'd9100000-0000-0000-0000-000000000002';
do $$
declare
  request_id uuid := 'd9400000-0000-0000-0000-000000000001';
  shop uuid := 'd9200000-0000-0000-0000-000000000001';
  item uuid := 'd9300000-0000-0000-0000-000000000001';
  due date := (now() at time zone 'Asia/Kolkata')::date + 2;
  thread uuid;
begin
  begin
    perform public.request_enquiry_quote(request_id, shop, item, due, 2, 'delivery');
    raise exception 'Unsupported delivery was accepted';
  exception when no_data_found then null;
  end;
  thread := public.request_enquiry_quote(request_id, shop, item, due, 2, 'pickup', 'Fixture notes');
  if public.request_enquiry_quote(request_id, shop, item, due, 2, 'pickup', 'Fixture notes') <> thread
    or (select count(*) from public.enquiry_messages where enquiry_id = thread) <> 1 then
    raise exception 'Retry duplicated the request or its message';
  end if;
  begin
    perform public.respond_to_enquiry_quote(request_id, 50000, due, '12:00');
    raise exception 'Buyer wrote a seller quote';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS buyer request, fulfilment validation and repeat submit';
end $$;

set local request.jwt.claim.sub = 'd9100000-0000-0000-0000-000000000003';
do $$
begin
  if exists (select 1 from public.enquiry_quote_requests where id = 'd9400000-0000-0000-0000-000000000001') then
    raise exception 'Outsider read a quote';
  end if;
  update public.business_preparation set lead_days = 30 where business_id = 'd9200000-0000-0000-0000-000000000001';
  if found then raise exception 'Outsider changed preparation time'; end if;
  begin
    perform public.respond_to_enquiry_quote('d9400000-0000-0000-0000-000000000001');
    raise exception 'Outsider accepted a quote';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS outsider cannot read, accept or change seller settings';
end $$;

set local request.jwt.claim.sub = 'd9100000-0000-0000-0000-000000000001';
do $$
declare
  request_id uuid := 'd9400000-0000-0000-0000-000000000001';
  due date := (now() at time zone 'Asia/Kolkata')::date + 2;
begin
  if (select quantity from public.enquiry_quote_requests where id = request_id) is distinct from 2 then
    raise exception 'Seller cannot read the request';
  end if;
  perform public.respond_to_enquiry_quote(request_id, 50000, due, '12:00');
  perform public.respond_to_enquiry_quote(request_id, 50000, due, '12:00');
  begin
    perform public.respond_to_enquiry_quote(request_id);
    raise exception 'Seller accepted their own quote';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS seller quote and repeat submit';
end $$;

set local request.jwt.claim.sub = 'd9100000-0000-0000-0000-000000000002';
do $$
declare
  request_id uuid := 'd9400000-0000-0000-0000-000000000001';
  thread uuid;
begin
  perform public.respond_to_enquiry_quote(request_id);
  perform public.respond_to_enquiry_quote(request_id);
  select enquiry_id into thread from public.enquiry_quote_requests
    where id = request_id and quote_total_paise = 50000 and accepted_at is not null;
  if thread is null or (select count(*) from public.enquiry_messages where enquiry_id = thread) <> 3 then
    raise exception 'Acceptance must preserve the amount and add exactly one message';
  end if;
  raise notice 'PASS accept exactly once with request, quote and acceptance messages';
end $$;

reset role;
update public.enquiries set customer_id = null where customer_id = 'd9100000-0000-0000-0000-000000000002';
do $$
begin
  if exists (select 1 from public.enquiry_quote_requests where id = 'd9400000-0000-0000-0000-000000000001') then
    raise exception 'Archiving the conversation must delete structured quote details';
  end if;
  raise notice 'PASS archived enquiry quote cleanup';
end $$;

rollback;
