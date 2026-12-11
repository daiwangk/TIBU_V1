-- Run after migration 0013 as a database owner against a disposable database or tibu-dev.
begin;

insert into auth.users (id, email) values
  ('08c00000-0000-4000-8000-000000000001', 'grievance-buyer-a@example.invalid'),
  ('08c00000-0000-4000-8000-000000000002', 'grievance-buyer-b@example.invalid'),
  ('08c00000-0000-4000-8000-000000000003', 'grievance-seller@example.invalid'),
  ('08c00000-0000-4000-8000-000000000004', 'grievance-admin@example.invalid');
update public.profiles set role = 'seller' where id = '08c00000-0000-4000-8000-000000000003';
update public.profiles set role = 'admin' where id = '08c00000-0000-4000-8000-000000000004';
insert into public.businesses (id, owner_id, slug, name, status) values
  ('08c00000-0000-4000-8000-000000000005', '08c00000-0000-4000-8000-000000000003',
   'grievance-sql-test-shop', 'Grievance SQL test shop', 'approved');
insert into public.enquiries (id, customer_id, business_id) values
  ('08c00000-0000-4000-8000-000000000006', '08c00000-0000-4000-8000-000000000001',
   '08c00000-0000-4000-8000-000000000005');

do $test$
declare complaint uuid; duplicate uuid; revision bigint;
  buyer_a uuid := '08c00000-0000-4000-8000-000000000001';
  buyer_b uuid := '08c00000-0000-4000-8000-000000000002';
  seller uuid := '08c00000-0000-4000-8000-000000000003';
  admin uuid := '08c00000-0000-4000-8000-000000000004';
  business uuid := '08c00000-0000-4000-8000-000000000005';
  thread uuid := '08c00000-0000-4000-8000-000000000006';
  actor_key text := repeat('a', 64);
  ip_key text := repeat('b', 64);
  payload jsonb := '{"name":"Test product","price_paise":20000,"details":{},"is_active":true,"available_today":false}';
  product uuid;
  product_complaint uuid;
  business_complaint uuid;
  guest_complaint uuid;
  other_complaint uuid;
begin
  set local role service_role;
  complaint := public.submit_complaint(buyer_a, null, 'thread', thread, 'other', 'Report body', actor_key, ip_key, business);
  duplicate := public.submit_complaint(buyer_a, null, 'thread', thread, 'other', 'Report body', actor_key, ip_key, business);
  if complaint <> duplicate then raise exception 'Retry did not return the original ID'; end if;
  begin
    perform public.submit_complaint(buyer_b, null, 'thread', thread, 'other', 'Report body', repeat('c',64), ip_key, thread);
    raise exception 'A stranger reported a private conversation';
  exception when no_data_found then null;
  end;
  for attempt in 1..4 loop
    perform public.submit_complaint(buyer_a, null, 'business', business, 'other', 'Report body', actor_key, ip_key, gen_random_uuid());
  end loop;
  begin
    perform public.submit_complaint(buyer_a, null, 'business', business, 'other', 'Report body', actor_key, ip_key, gen_random_uuid());
    raise exception 'Limit did not reject request';
  exception when raise_exception then
    if sqlerrm <> 'complaint_rate_limited' then raise; end if;
  end;
  guest_complaint := public.submit_complaint(null, 'guest@example.invalid', 'business', business, 'other', 'Guest report',
    repeat('d', 64), ip_key, gen_random_uuid());
  business_complaint := public.submit_complaint(buyer_b, null, 'business', business, 'other', 'Listing report',
    repeat('c', 64), ip_key, gen_random_uuid());

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', buyer_a::text, true);
  if (select count(*) from public.my_complaints()) <> 5 then raise exception 'Reporter cannot see own reports'; end if;
  if exists (select 1 from public.complaints where id = complaint) then raise exception 'Reporter sees private data'; end if;
  begin
    perform public.review_complaint(complaint, 'resolved', 'private', 'public', 1);
    raise exception 'Buyer can review complaints';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', buyer_b::text, true);
  if (select array_agg(c.id) from public.my_complaints() c) is distinct from array[business_complaint] then
    raise exception 'Reporter B can read complaints from another reporter or cannot see their own';
  end if;
  perform set_config('request.jwt.claim.sub', seller::text, true);
  if exists (select 1 from public.complaints where id = complaint) then raise exception 'Seller sees reported item data'; end if;
  begin
    perform public.save_product_with_consent(null, payload, 'stale');
    raise exception 'Stale consent was accepted';
  exception when invalid_parameter_value then null;
  end;
  product := public.save_product_with_consent(null, payload, (select consent_version from public.grievance_config()));
  begin
    update public.products set name = 'Bypass' where id = product;
    raise exception 'Direct product write bypassed consent';
  exception when insufficient_privilege then null;
  end;
  update public.products set available_today = true where id = product;

  set local role service_role;
  product_complaint := public.submit_complaint(buyer_b, null, 'product', product, 'other', 'Product report',
    repeat('c', 64), ip_key, gen_random_uuid());
  other_complaint := public.submit_complaint(buyer_b, null, 'business', business, 'other', 'Second listing report',
    repeat('c', 64), ip_key, gen_random_uuid());

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', seller::text, true);
  if exists (select 1 from public.complaints where id in (product_complaint, business_complaint))
     or exists (select 1 from public.complaint_history where complaint_id in (product_complaint, business_complaint))
     or exists (select 1 from public.my_complaints()) then
    raise exception 'Seller sees a complaint about their own product or business';
  end if;
  perform set_config('request.jwt.claim.sub', '', true);
  if exists (select 1 from public.complaints) or exists (select 1 from public.complaint_history)
     or exists (select 1 from public.my_complaints()) then
    raise exception 'Guest without a reporter ID sees complaint data';
  end if;

  set local role anon;
  if has_table_privilege('public.complaints', 'select')
     or has_table_privilege('public.complaint_history', 'select')
     or has_function_privilege('public.my_complaints(integer)', 'execute') then
    raise exception 'Anon has direct complaint access';
  end if;
  begin
    perform id from public.complaints limit 1;
    raise exception 'Anon queried complaints directly';
  exception when insufficient_privilege then null;
  end;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', admin::text, true);
  if (select count(*) from public.complaints where id in (
    complaint, guest_complaint, product_complaint, business_complaint, other_complaint
  )) <> 5 then raise exception 'Admin cannot read all complaint types'; end if;
  select max(h.id) into revision from public.complaint_history h where h.complaint_id = complaint;
  if revision is null then raise exception 'Admin cannot see initial audit entry'; end if;
  perform public.review_complaint(complaint, 'resolved', 'private note', 'public reply', revision);
  begin
    perform public.review_complaint(complaint, 'in_review', null, null, revision);
    raise exception 'Stale editor overwrote a complaint';
  exception when serialization_failure then null;
  end;
  if not exists (select 1 from public.complaint_history h where h.complaint_id = complaint
      and h.actor_id = admin and h.admin_note = 'private note' and h.status = 'resolved') then
    raise exception 'Missing admin history';
  end if;

  perform set_config('request.jwt.claim.sub', buyer_a::text, true);
  if exists (select 1 from public.my_complaints() c where c.id in (product_complaint, business_complaint, other_complaint)) then
    raise exception 'Reporter A can read reporter B complaints';
  end if;
  if not exists (select 1 from public.my_complaints() c where c.id = complaint
      and c.status = 'resolved' and c.reply = 'public reply' and c.resolved_at is not null) then
    raise exception 'Reporter cannot read the resolution';
  end if;
  reset role;
  if not exists (select 1 from public.content_consents where target_id = product
      and user_id = seller and version = (select consent_version from public.grievance_config()) and accepted_at is not null) then
    raise exception 'Acceptance was not recorded';
  end if;
end
$test$;

rollback;

select 'PASS: guest, anon, reporter A/B, seller product/business, admin history, consent, retry and rate limit' as result;
