-- Fixtures and changes are rolled back. Run as postgres on the development database.
\set ON_ERROR_STOP 1
begin;

do $$
begin
  -- Friday 11:59 / 12:00 in India, Sat + Sun closed, one working day of lead time.
  if not public.preparation_meets_deadline('2026-12-11 11:59', '2026-12-14', 1::smallint, 96::smallint, '12:00')
     or public.preparation_meets_deadline('2026-12-11 12:00', '2026-12-14', 1::smallint, 96::smallint, '12:00')
     or not public.preparation_meets_deadline('2026-12-11 12:00', '2026-12-15', 1::smallint, 96::smallint, '12:00')
     or public.preparation_meets_deadline('2026-12-11 11:59', '2026-12-13', 0::smallint, 96::smallint, null)
     or not public.preparation_meets_deadline('2026-12-13 09:00', '2026-12-14', 0::smallint, 96::smallint, '12:00')
     or not public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-25', 10::smallint, 96::smallint, null)
     or public.preparation_meets_deadline('2026-12-11 11:00', '2026-12-24', 10::smallint, 96::smallint, null) then
    raise exception 'Working-day calculation failed';
  end if;
  raise notice 'PASS cutoff boundary, weekly closure, next open start and multiweek lead time';
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('da100000-0000-0000-0000-000000000001', 'lifecycle-owner@example.invalid', '{"signup_as":"seller"}'),
  ('da100000-0000-0000-0000-000000000002', 'lifecycle-buyer@example.invalid', '{}'),
  ('da100000-0000-0000-0000-000000000003', 'lifecycle-outsider@example.invalid', '{}');
insert into public.categories (slug, name) values ('lifecycle-regression', 'Lifecycle regression');
insert into public.businesses (id, owner_id, slug, name, status, category_id, pickup_available)
select 'da200000-0000-0000-0000-000000000001', 'da100000-0000-0000-0000-000000000001',
  'lifecycle-shop', 'Lifecycle fixture shop', 'approved', id, true
from public.categories where slug = 'lifecycle-regression';
insert into public.products (id, business_id, name, price_paise, available_today)
values ('da300000-0000-0000-0000-000000000001', 'da200000-0000-0000-0000-000000000001', 'Lifecycle product', 20000, true);

set local role authenticated;
set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000001';
insert into public.business_preparation (business_id, lead_days, days_off)
values ('da200000-0000-0000-0000-000000000001', 0, (1 << (extract(isodow from (now() at time zone 'Asia/Kolkata'))::int - 1))::smallint);
set local role anon;
do $$
declare
  today date := (statement_timestamp() at time zone 'Asia/Kolkata')::date;
begin
  if exists (select 1 from public.search_ready_products(today, p_category => 'lifecycle-regression'))
    or not exists (select 1 from public.search_ready_products(today + 1, p_category => 'lifecycle-regression')) then
    raise exception 'Search did not apply the weekly schedule';
  end if;
  raise notice 'PASS public search hides closed dates and returns the next open date';
end $$;

set local role authenticated;
set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000002';
select public.request_enquiry_quote(
  'da400000-0000-0000-0000-000000000001',
  'da200000-0000-0000-0000-000000000001',
  'da300000-0000-0000-0000-000000000001',
  (now() at time zone 'Asia/Kolkata')::date + 3, 2, 'pickup');

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000001';
do $$
declare
  request uuid := 'da400000-0000-0000-0000-000000000001';
  ready date := (now() at time zone 'Asia/Kolkata')::date + 3;
begin
  begin
    perform public.act_on_enquiry_quote(request, 'offer', 0, 25000, ready, '13:00', now() + interval '5 days');
    raise exception 'Expiry after promised readiness was allowed';
  exception when invalid_parameter_value then
    if sqlerrm <> 'invalid_seller_quote' then raise; end if;
  end;
  perform public.act_on_enquiry_quote(request, 'offer', 0, 25000, ready, '13:00', now() + interval '1 day');
  perform public.act_on_enquiry_quote(request, 'offer', 0, 25000, ready, '13:00', now() + interval '1 day');
  if (select count(*) from public.enquiry_quote_versions where request_id = request) <> 1 then
    raise exception 'Retry created a duplicate version';
  end if;
  begin
    perform public.act_on_enquiry_quote(request, 'decline', 1);
    raise exception 'Seller was allowed to decline';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS seller send retries, expiry validation and seller decline denial';
end $$;

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000003';
do $$
declare request uuid := 'da400000-0000-0000-0000-000000000001';
begin
  if exists (select 1 from public.enquiry_quote_versions where request_id = request) then
    raise exception 'Unrelated account read quote history';
  end if;
  begin
    perform public.act_on_enquiry_quote(request, 'accept', 1);
    raise exception 'Unrelated account accepted the quote';
  exception when insufficient_privilege then null;
  end;
  update public.business_preparation set cutoff_ist = '02:00' where business_id = 'da200000-0000-0000-0000-000000000001';
  if found then raise exception 'Unrelated account changed seller cutoff'; end if;
  raise notice 'PASS quote history and seller schedule remain access-controlled';
end $$;

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000002';
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'decline', 1);
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'decline', 1);
do $$
begin
  begin
    perform public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'accept', 1);
    raise exception 'Declined offer accepted';
  exception when invalid_parameter_value then
    if sqlerrm <> 'quote_no_longer_open' then raise; end if;
  end;
end $$;

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000001';
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'offer', 1, 27000,
  (now() at time zone 'Asia/Kolkata')::date + 3, '14:00', now() + interval '1 day');

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000002';
do $$
declare request uuid := 'da400000-0000-0000-0000-000000000001';
begin
  begin
    perform public.respond_to_enquiry_quote(request);
    raise exception 'Legacy/stale client accepted a revised offer';
  exception when invalid_parameter_value then
    if sqlerrm <> 'quote_version_changed' then raise; end if;
  end;
  if not exists (select 1 from public.enquiry_quote_versions where request_id = request
    and version = 1 and total_paise = 25000 and declined_at is not null) then
    raise exception 'The original offer history was lost';
  end if;
  raise notice 'PASS buyer decline, seller revision, retained history and stale acceptance rejection';
end $$;

reset role;
update public.enquiry_quote_versions set expires_at = now() - interval '1 second'
  where request_id = 'da400000-0000-0000-0000-000000000001' and version = 2;
set local role authenticated;
do $$
declare request uuid := 'da400000-0000-0000-0000-000000000001';
begin
  begin
    perform public.act_on_enquiry_quote(request, 'accept', 2);
    raise exception 'Expired offer accepted';
  exception when invalid_parameter_value then
    if sqlerrm <> 'quote_no_longer_open' then raise; end if;
  end;
  raise notice 'PASS the database rejects acceptance after the explicit expiry';
end $$;

set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000001';
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'offer', 2, 29000,
  (now() at time zone 'Asia/Kolkata')::date + 3, '14:00', now() + interval '1 day');
set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000002';
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'accept', 3);
select public.act_on_enquiry_quote('da400000-0000-0000-0000-000000000001', 'accept', 3);
set local request.jwt.claim.sub = 'da100000-0000-0000-0000-000000000001';
do $$
declare
  request uuid := 'da400000-0000-0000-0000-000000000001';
  thread uuid;
begin
  select enquiry_id into thread from public.enquiry_quote_requests
    where id = request and accepted_at is not null and quote_total_paise = 29000;
  if thread is null or (select count(*) from public.enquiry_messages where enquiry_id = thread) <> 6 then
    raise exception 'Quote messages or final acceptance were incorrect';
  end if;
  begin
    perform public.act_on_enquiry_quote(request, 'offer', 3, 35000,
      (now() at time zone 'Asia/Kolkata')::date + 3, '15:00', now() + interval '1 day');
    raise exception 'Accepted quote was revised';
  exception when invalid_parameter_value then
    if sqlerrm <> 'quote_already_accepted' then raise; end if;
  end;
  raise notice 'PASS expired offer can be revised, acceptance is final, and repeats do not duplicate messages';
end $$;

reset role;
update public.enquiries set customer_id = null where customer_id = 'da100000-0000-0000-0000-000000000002';
do $$
begin
  if exists (select 1 from public.enquiry_quote_versions where request_id = 'da400000-0000-0000-0000-000000000001') then
    raise exception 'Archiving the thread did not remove its quote history';
  end if;
  raise notice 'PASS archive cleanup removes quote history';
end $$;

rollback;
