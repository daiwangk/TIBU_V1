insert into auth.users(id,email,raw_user_meta_data)
select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'fixture'||i||'@example.invalid',jsonb_build_object('full_name','Synthetic'||i,'signup_as',case when i in (1,4) then 'seller' else 'customer' end) from generate_series(1,7) i;
insert into auth.identities(user_id) select id from auth.users;
update profiles set role='admin' where full_name='Synthetic3';
update profiles set home_lat=case when full_name='Synthetic5' then 20 else 19 end,home_lng=72,notify_digest=full_name<>'Synthetic6' where full_name in ('Synthetic2','Synthetic5','Synthetic6');
insert into businesses(owner_id,slug,name,status,approved_at,lat,lng) select id,'lab-shop','Sample shop','approved',now(),19,72 from profiles where full_name='Synthetic1';
insert into businesses(owner_id,slug,name) select id,'other-shop','Second shop' from profiles where full_name='Synthetic4';
insert into products(business_id,name,price_paise) select id,'Test object',15000 from businesses where slug='lab-shop';
insert into enquiries(customer_id,business_id,product_id) select u.id,p.business_id,p.id from products p,profiles u where u.full_name='Synthetic2';
insert into enquiry_messages(enquiry_id,sender_id,body) select id,customer_id,'Retain this message' from enquiries;
insert into complaints(reporter_id,target_type,target_id,reason,details,admin_note,reply) select customer_id,'business',business_id,'other','Synthetic statement','Synthetic2 fixture2@example.invalid','Synthetic statement' from enquiries;
insert into complaint_history(complaint_id,status,admin_note,reply) select id,status,admin_note,reply from complaints;
insert into reviews(user_id,business_id,rating,body) select customer_id,business_id,4,'Synthetic2 fixture2@example.invalid' from enquiries;
insert into storage.objects(bucket_id,name,owner_id) select 'avatars',owner_id||'/a.webp',owner_id::text from businesses where slug='lab-shop';
insert into storage.objects(bucket_id,name,owner_id) select 'business-media',id||'/b.webp',owner_id::text from businesses where slug='lab-shop';

