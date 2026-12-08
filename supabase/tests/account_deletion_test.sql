-- tibu-dev only. All fixtures, including the last-admin scenario, roll back.
begin;

do $test$
declare
  buyer uuid := gen_random_uuid();
  other_buyer uuid := gen_random_uuid();
  seller uuid := gen_random_uuid();
  admin_user uuid := gen_random_uuid();
  business uuid := gen_random_uuid();
  product uuid := gen_random_uuid();
  buyer_thread uuid := gen_random_uuid();
  seller_thread uuid := gen_random_uuid();
  buyer_review uuid := gen_random_uuid();
  seller_review uuid := gen_random_uuid();
  audit_count bigint;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (buyer, buyer || '@example.invalid', '{"full_name":"Buyer A"}'),
    (other_buyer, other_buyer || '@example.invalid', '{"full_name":"Buyer B"}'),
    (seller, seller || '@example.invalid', '{"signup_as":"seller"}'),
    (admin_user, admin_user || '@example.invalid', '{}');
  update public.profiles set role = 'admin' where id = admin_user;

  insert into public.businesses (id, owner_id, slug, name, status, approved_by)
    values (business, seller, 'account-deletion-test-' || business, 'Account deletion test shop', 'approved', admin_user);
  insert into public.products (id, business_id, name, price_paise, is_active)
    values (product, business, 'Account deletion test product', 10000, true);
  insert into public.enquiries (id, customer_id, business_id, product_id) values
    (buyer_thread, buyer, business, product), (seller_thread, other_buyer, business, product);
  insert into public.enquiry_messages (enquiry_id, sender_id, body) values
    (buyer_thread, buyer, 'Buyer message'), (buyer_thread, seller, 'Seller reply'),
    (seller_thread, other_buyer, 'Other buyer message'), (seller_thread, seller, 'Other seller reply');
  insert into public.reviews (id, business_id, user_id, rating) values
    (buyer_review, business, buyer, 5), (seller_review, business, other_buyer, 4);
  insert into public.saved_businesses (user_id, business_id) values (buyer, business), (other_buyer, business);
  insert into public.saved_products (user_id, product_id) values (buyer, product);
  insert into public.recent_views (user_id, product_id) values (buyer, product);
  insert into public.contact_events (user_id, business_id, channel) values (buyer, business, 'call');

  set local role anon;
  begin
    perform public.begin_account_deletion(buyer);
    raise exception 'Anonymous caller was able to start deletion';
  exception when insufficient_privilege then null;
  end;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', other_buyer::text, true);
  begin
    perform public.begin_account_deletion(buyer);
    raise exception 'Buyer B can delete Buyer A';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.account_deletion_objects(buyer);
    raise exception 'Buyer B can list Buyer A storage objects';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.account_deletion_audit;
    raise exception 'A buyer can read the deletion audit';
  exception when insufficient_privilege then null;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);

  set local role service_role;
  perform public.begin_account_deletion(buyer);
  perform public.begin_account_deletion(buyer);
  reset role;
  if exists (select 1 from public.profiles where id = buyer)
    or exists (select 1 from public.saved_businesses where user_id = buyer)
    or exists (select 1 from public.saved_products where user_id = buyer)
    or exists (select 1 from public.recent_views where user_id = buyer)
    or exists (select 1 from public.contact_events where user_id = buyer)
    or exists (select 1 from public.notifications where user_id = buyer)
  then raise exception 'Buyer data still exists'; end if;
  if not exists (select 1 from auth.users where id = buyer)
    or not exists (select 1 from public.account_deletion_jobs where subject_key = public.account_deletion_fingerprint('account', buyer))
  then raise exception 'A failed external cleanup cannot resume'; end if;
  if not exists (select 1 from public.reviews where id = buyer_review and reviewer_name = 'Deleted user' and user_id is null)
    or not exists (select 1 from public.enquiry_messages where enquiry_id = buyer_thread and body = 'Buyer message' and sender_id is null)
  then raise exception 'Buyer content was lost or identifiable'; end if;
  if not exists (select 1 from public.saved_businesses where user_id = other_buyer and business_id = business)
  then raise exception 'Buyer deletion touched another buyer'; end if;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', seller::text, true);
  if not exists (select 1 from public.my_enquiries('seller') where enquiry_id = buyer_thread and customer_name = 'Deleted user')
  then raise exception 'Seller lost the retained buyer thread'; end if;
  begin
    insert into public.enquiry_messages (enquiry_id, sender_id, body) values (buyer_thread, seller, 'Unexpected reply');
    raise exception 'Seller can reply to a deleted buyer';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', other_buyer::text, true);
  if exists (select 1 from public.enquiry_messages where enquiry_id = buyer_thread)
  then raise exception 'Buyer B can read Buyer A history'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);

  perform public.begin_account_deletion(seller);
  set local role anon;
  if exists (select 1 from public.businesses where id = business)
    or exists (select 1 from public.products where id = product)
    or exists (select 1 from public.reviews where id = seller_review)
  then raise exception 'Deleted seller data still visible to discovery'; end if;
  reset role;
  if not exists (select 1 from public.reviews where id = seller_review and business_id is null and user_id is null)
  then raise exception 'Seller listing review was lost or identifiable'; end if;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', other_buyer::text, true);
  if not exists (select 1 from public.my_enquiries('customer') where enquiry_id = seller_thread and business_name = 'Deleted user')
  then raise exception 'Buyer lost the retained seller thread'; end if;
  perform public.mark_enquiry_read(seller_thread);
  if exists (select 1 from public.enquiry_messages where enquiry_id = seller_thread and read_at is null and sender_id is null)
  then raise exception 'Anonymised message could not be marked read'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);

  select count(*) into audit_count from public.account_deletion_audit;
  delete from auth.users where id in (buyer, seller);
  if (select count(*) from public.account_deletion_audit) <> audit_count + 2
    or exists (select 1 from public.account_deletion_jobs where subject_key in (
       public.account_deletion_fingerprint('account', buyer), public.account_deletion_fingerprint('account', seller)))
  then raise exception 'Auth deletion did not finalise the jobs and write the audit'; end if;

  update public.profiles set role = 'customer' where role = 'admin' and id <> admin_user;
  begin
    perform public.begin_account_deletion(admin_user);
    raise exception 'The last admin was able to start deletion';
  exception when check_violation then
    if sqlerrm <> 'last_admin' then raise; end if;
  end;
  raise notice 'Account deletion regression passed';
end
$test$;

select 'PASS: permission, retry, retained history, seller visibility, deletion audit and last-admin protection' as result;
rollback;
