-- Run only on a disposable restore. Fixture data and trigger changes roll back.
create function pg_temp.check_deletion_order()
returns void language plpgsql as $test$
declare
  seller uuid := gen_random_uuid();
  buyer_one uuid := gen_random_uuid();
  buyer_two uuid := gen_random_uuid();
  admin_user uuid := gen_random_uuid();
  shop uuid := gen_random_uuid();
  other_shop uuid := gen_random_uuid();
  first_product uuid := gen_random_uuid();
  second_product uuid := gen_random_uuid();
  third_product uuid := gen_random_uuid();
  first_thread uuid := gen_random_uuid();
  second_thread uuid := gen_random_uuid();
  general_thread uuid := gen_random_uuid();
  first_review uuid := gen_random_uuid();
  second_review uuid := gen_random_uuid();
  retained_contact bigint;
begin
  insert into auth.users (id, email) select id, id || '@example.invalid'
    from unnest(array[seller, buyer_one, buyer_two, admin_user]) ids(id);
  update public.profiles set role = 'admin' where id = admin_user;
  insert into public.businesses (id, owner_id, slug, name, status, approved_by)
  values (shop, seller, 'order-test-' || shop, 'Order test shop', 'approved', admin_user),
         (other_shop, admin_user, 'order-test-' || other_shop, 'Separate test shop', 'approved', admin_user);
  insert into public.products (id, business_id, name, price_paise)
  select id, shop, 'Order test product', 2500 from unnest(array[first_product, second_product, third_product]) ids(id);
  insert into public.enquiries (id, customer_id, business_id, product_id)
  values (first_thread, buyer_one, shop, first_product), (second_thread, buyer_two, shop, second_product),
         (general_thread, buyer_two, other_shop, null);
  insert into public.enquiry_messages (enquiry_id, sender_id, body)
  values (first_thread, buyer_one, 'Buyer one question'), (first_thread, seller, 'First seller reply'),
         (second_thread, buyer_two, 'Buyer two question'), (second_thread, seller, 'Second seller reply');
  insert into public.reviews (id, business_id, user_id, rating)
  values (first_review, shop, buyer_one, 5), (second_review, shop, buyer_two, 4);
  insert into public.saved_products (user_id, product_id)
  values (buyer_one, first_product), (buyer_two, second_product), (buyer_two, third_product);
  insert into public.saved_businesses (user_id, business_id) values (buyer_one, shop), (buyer_two, shop);
  insert into public.recent_views (user_id, product_id) values (buyer_two, third_product);
  insert into public.contact_events (user_id, business_id, product_id, channel)
  values (buyer_one, shop, first_product, 'call'), (seller, other_shop, null, 'call');
  -- The independent FKs permit a legacy event that names a different business.
  insert into public.contact_events (user_id, business_id, product_id, channel)
  values (buyer_two, other_shop, third_product, 'call') returning id into retained_contact;
  insert into public.admin_actions (admin_id, business_id, action)
  values (admin_user, shop, 'approve');

  set local role service_role;
  perform public.begin_account_deletion(seller);
  reset role;

  if exists(select from public.products where id in (first_product, second_product, third_product))
     or exists(select from public.saved_products where product_id in (first_product, second_product, third_product))
     or exists(select from public.saved_businesses where business_id = shop)
     or exists(select from public.recent_views where product_id = third_product) then
    raise exception 'Seller product or saved data still exists';
  end if;
  if not exists(select from public.contact_events where id = retained_contact and business_id = other_shop and product_id is null)
     or exists(select from public.contact_events where user_id = seller or business_id = shop)
     or not exists(select from public.admin_actions where admin_id = admin_user and business_id is null and action = 'approve') then
    raise exception 'Contact or admin history did not detach correctly';
  end if;
  if (select count(*) from public.enquiries where id in (first_thread, second_thread)
      and business_id is null and product_id is null and product_removed and status = 'open') <> 2
     or not exists(select from public.enquiries where id = general_thread and not product_removed) then
    raise exception 'Product history was lost or a general enquiry was marked';
  end if;
  if (select count(*) from public.reviews where id in (first_review, second_review)
      and user_id is null and business_id is null and reviewer_name = 'Deleted user') <> 2
     or (select count(*) from public.enquiry_messages where enquiry_id in (first_thread, second_thread) and sender_id is null) <> 2
     or (select count(*) from public.notifications where user_id in (buyer_one, buyer_two)
         and type = 'enquiry_reply' and title = 'Deleted user replied'
         and payload->>'product_unavailable' = 'true'
         and payload->>'enquiry_id' in (first_thread::text, second_thread::text)) <> 2 then
    raise exception 'Reviews messages or notifications lost anonymised history';
  end if;

  perform set_config('request.jwt.claim.sub', buyer_one::text, true);
  set local role authenticated;
  if not exists(select from public.my_enquiries('customer') where enquiry_id = first_thread
      and product_id is null and product_name = 'Product no longer available' and business_name = 'Deleted user') then
    raise exception 'Buyer cannot open the retained product enquiry';
  end if;
  begin
    insert into public.enquiry_messages (enquiry_id, sender_id, body)
    values (first_thread, buyer_one, 'Unexpected archived reply');
    raise exception 'Archived thread accepted a new message';
  exception when insufficient_privilege then null;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);

  set local role service_role;
  perform public.begin_account_deletion(buyer_one);
  reset role;
  delete from auth.users where id in (seller, buyer_one);
  if not exists(select from public.enquiries where id = first_thread and customer_id is null and business_id is null and product_removed)
     or (select count(*) from public.enquiry_messages where enquiry_id = first_thread and sender_id is null) <> 2
     or not exists(select from public.enquiries where id = second_thread and customer_id = buyer_two)
     or (select count(*) from public.reviews where id in (first_review, second_review)) <> 2
     or exists(select from public.account_deletion_jobs where subject_key in (
       public.account_deletion_fingerprint('account', seller), public.account_deletion_fingerprint('account', buyer_one))) then
    raise exception 'Buyer deletion after seller lost or exposed retained history';
  end if;
end
$test$;

begin;
select pg_temp.check_deletion_order();
select 'PASS: three products, two buyers, saved data, open threads, retained history, and buyer deletion after seller';
rollback;

begin;
do $reverse$
declare
  before_first name;
  after_first name;
  products_fk text;
  enquiries_fk text;
begin
  select c.conname into before_first
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_constraint c on c.oid = t.tgconstraint
  join pg_catalog.pg_proc p on p.oid = t.tgfoid
  where t.tgrelid = 'public.businesses'::regclass
    and c.conname in ('products_business_id_fkey', 'enquiries_business_id_fkey')
    and p.proname in ('RI_FKey_cascade_del', 'RI_FKey_setnull_del')
  order by t.tgname limit 1;

  select pg_catalog.pg_get_constraintdef(oid) into strict products_fk
    from pg_catalog.pg_constraint where conrelid = 'public.products'::regclass and conname = 'products_business_id_fkey';
  select pg_catalog.pg_get_constraintdef(oid) into strict enquiries_fk
    from pg_catalog.pg_constraint where conrelid = 'public.enquiries'::regclass and conname = 'enquiries_business_id_fkey';
  alter table public.products drop constraint products_business_id_fkey;
  alter table public.enquiries drop constraint enquiries_business_id_fkey;
  if before_first = 'products_business_id_fkey' then
    execute 'alter table public.enquiries add constraint enquiries_business_id_fkey ' || enquiries_fk;
    execute 'alter table public.products add constraint products_business_id_fkey ' || products_fk;
  else
    execute 'alter table public.products add constraint products_business_id_fkey ' || products_fk;
    execute 'alter table public.enquiries add constraint enquiries_business_id_fkey ' || enquiries_fk;
  end if;

  select c.conname into after_first
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_constraint c on c.oid = t.tgconstraint
  join pg_catalog.pg_proc p on p.oid = t.tgfoid
  where t.tgrelid = 'public.businesses'::regclass
    and c.conname in ('products_business_id_fkey', 'enquiries_business_id_fkey')
    and p.proname in ('RI_FKey_cascade_del', 'RI_FKey_setnull_del')
  order by t.tgname limit 1;
  if before_first is null or after_first is null or before_first = after_first then
    raise exception 'The two cascade triggers were not reversed';
  end if;
end
$reverse$;
select pg_temp.check_deletion_order();
select 'PASS: same seller then buyer assertions with confirmed reversed cascade triggers';
rollback;
