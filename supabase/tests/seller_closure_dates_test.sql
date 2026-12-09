-- Run on the development project. Fixtures roll back.
\set ON_ERROR_STOP 1
begin;
do $$
declare
  closed date[] := array['2026-12-11'::date, '2026-12-12'::date, '2026-12-11'::date];
begin
  if public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-11', 0::smallint, 96::smallint, '12:00', closed)
     or not public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-14', 0::smallint, 96::smallint, '12:00', closed)
     or public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-14', 1::smallint, 96::smallint, '12:00', closed)
     or not public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-15', 1::smallint, 96::smallint, '12:00', closed)
     or not public.preparation_meets_deadline('2026-12-11 12:00', '2026-12-14', 0::smallint, 96::smallint, '12:00', closed) then
    raise exception 'One-off closures did not combine correctly with weekly days off and cutoff';
  end if;
  raise notice 'PASS closure on intake day or deadline, weekly overlap, cutoff and duplicate exceptions';
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('db100000-0000-0000-0000-000000000001', 'closure-owner@example.invalid', '{"signup_as":"seller"}'),
  ('db100000-0000-0000-0000-000000000002', 'closure-outsider@example.invalid', '{}');
insert into public.categories (slug, name) values ('closure-regression', 'Closure regression');
insert into public.businesses (id, owner_id, slug, name, status, category_id)
select 'db200000-0000-0000-0000-000000000001', 'db100000-0000-0000-0000-000000000001',
  'closure-shop', 'Closure fixture shop', 'approved', id from public.categories where slug = 'closure-regression';
insert into public.products (id, business_id, name, price_paise, available_today)
values ('db300000-0000-0000-0000-000000000001', 'db200000-0000-0000-0000-000000000001', 'Closure regression product', 20000, true);

set local role authenticated;
set local request.jwt.claim.sub = 'db100000-0000-0000-0000-000000000001';
insert into public.business_preparation(business_id, lead_days, closed_dates)
values ('db200000-0000-0000-0000-000000000001', 0, array[(now() at time zone 'Asia/Kolkata')::date + 1]);

set local request.jwt.claim.sub = 'db100000-0000-0000-0000-000000000002';
do $$
begin
  update public.business_preparation set closed_dates = '{}' where business_id = 'db200000-0000-0000-0000-000000000001';
  if found then raise exception 'Outsider modified one-off closures'; end if;
  raise notice 'PASS only the shop owner can change the schedule';
end $$;

set local role anon;
do $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if exists (select 1 from public.search_ready_products(today + 1, p_category => 'closure-regression'))
    or not exists (select 1 from public.search_ready_products(today + 2, p_category => 'closure-regression')) then
    raise exception 'Ready by search did not filter a saved closure';
  end if;
  raise notice 'PASS Ready by excludes a seller closure and returns an open date';
end $$;

set local role authenticated;
set local request.jwt.claim.sub = 'db100000-0000-0000-0000-000000000001';
update public.business_preparation set closed_dates = '{}' where business_id = 'db200000-0000-0000-0000-000000000001';
set local role anon;
do $$
begin
  if not exists (select 1 from public.search_ready_products(
      (now() at time zone 'Asia/Kolkata')::date + 1, p_category => 'closure-regression')) then
    raise exception 'Clearing the closure did not reopen the date';
  end if;
  raise notice 'PASS removing a closure makes the date searchable again';
end $$;
rollback;
