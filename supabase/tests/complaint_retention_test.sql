begin;
create temp table audit_fk as
select oid creation_oid, conrelid::regclass rel, conname, pg_get_constraintdef(oid) def
from pg_constraint where contype='f' and connamespace='public'::regnamespace and
confrelid in ('public.profiles'::regclass,'public.businesses'::regclass,'public.products'::regclass);
do $shuffle$
declare r record;
begin
 for r in select * from audit_fk loop execute format('alter table %s drop constraint %I',r.rel,r.conname); end loop;
 for r in select * from audit_fk order by md5(conname||'seed-107') loop
  execute format('alter table %s add constraint %I %s',r.rel,r.conname,r.def);
 end loop;
end $shuffle$;
create temp table audit_fail(seed int, state text);
do $audit$
declare seed int; buyer uuid; seller uuid; shop uuid; product uuid; thread uuid; review uuid; subject uuid; expected int;
begin
 for seed in 1..200 loop
  begin
   perform setseed(seed/201.0);
   buyer:=gen_random_uuid(); seller:=gen_random_uuid(); shop:=gen_random_uuid(); product:=gen_random_uuid(); thread:=gen_random_uuid(); review:=gen_random_uuid();
   insert into auth.users(id,email) select id,id||'@example.invalid' from unnest(array[buyer,seller]) f(id);
   insert into public.businesses(id,owner_id,slug,name,status) values(shop,seller,'audit-'||shop,'Audit fixture','approved');
   expected:=1+floor(random()*5)::int;
   insert into public.products(id,business_id,name,price_paise) select case when i=1 then product else gen_random_uuid() end,shop,'Fixture',100 from generate_series(1,expected)i;
   insert into public.enquiries(id,business_id,product_id,customer_id) values(thread,shop,product,buyer);
   insert into public.enquiry_messages(enquiry_id,sender_id,body) values(thread,buyer,'Question'),(thread,seller,'Reply');
   insert into public.reviews(id,business_id,user_id,rating,body) values(review,shop,buyer,5,'Useful review fixture@example.invalid');
   insert into public.saved_products(user_id,product_id) values(buyer,product);
   insert into public.recent_views(user_id,product_id) values(buyer,product);
   insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values(buyer,'https://example.invalid/'||buyer,repeat('a',40),repeat('b',16));
   insert into public.complaints(reporter_id,target_type,target_id,reason,details) values(buyer,'product',product,'other','Synthetic contact fixture@example.invalid');
   insert into public.content_consents(user_id,version,target_type,target_id) select seller,version,'product',product from public.content_consent_versions where active;
   insert into storage.objects(bucket_id,name,owner_id) values('avatars',buyer||'/audit.jpg',buyer::text),('business-media',shop||'/audit.jpg',seller::text);
   update public.profiles set full_name='Fixture (Reporter)' where id=buyer;
   update public.complaints set admin_note='Keep case note fixture@example.invalid Fixture (Reporter)', reply='Case received' where reporter_id=buyer;
   insert into public.complaint_history(complaint_id,status,admin_note,reply) select id,status,admin_note,reply from public.complaints where reporter_id=buyer;
   insert into public.complaints(guest_email,target_type,target_id,reason,details) values('guest@example.invalid','product',product,'other','Independent guest report');
   foreach subject in array (case when random()<0.5 then array[buyer,seller] else array[seller,buyer] end) loop
    if subject=seller and exists(select from public.profiles where id=buyer) then
      perform public.begin_account_deletion(subject);
      if not exists(select from public.complaints where reporter_id=buyer and target_id=product and details='Synthetic contact fixture@example.invalid') then raise exception 'Unaffected reporter data lost'; end if;
    end if;
    perform public.begin_account_deletion(subject);
    perform public.begin_account_deletion(subject);
    if not exists(select from public.account_deletion_objects(subject) where object_name=case when subject=buyer then buyer||'/audit.jpg' else shop||'/audit.jpg' end) then raise exception 'missing storage cleanup target'; end if;
    if exists(select from public.push_subscriptions where user_id=subject) or exists(select from public.content_consents where user_id=subject) or exists(select from public.complaints where reporter_id=subject) then raise exception 'linked personal record remains'; end if;
    delete from auth.users where id=subject;
    if exists(select from public.profiles where id=subject) or exists(select from public.notifications where user_id=subject)
      or exists(select from public.account_deletion_jobs where subject_key=public.account_deletion_fingerprint('account',subject)) then raise exception 'fixture cleanup'; end if;
   end loop;
   if not exists(select from public.complaints where target_id=product and reporter_id is null and guest_email is null and details='[removed]' and admin_note='Keep case note [x] [x]' and reply='Case received')
     or not exists(select from public.complaint_history h join public.complaints c on c.id=h.complaint_id where c.target_id=product and h.admin_note='Keep case note [x] [x]' and h.reply='Case received')
     or exists(select from public.complaint_history h join public.complaints c on c.id=h.complaint_id where c.target_id=product and concat_ws(' ',h.admin_note,h.reply) like '%fixture@example.invalid%')
     or not exists(select from public.complaints where target_id=product and guest_email='guest@example.invalid' and details='Independent guest report') then raise exception 'Complaint retention mismatch'; end if;
   if exists(select from public.products where business_id=shop) or exists(select from public.saved_products where user_id=buyer)
     or not exists(select from public.reviews where id=review and user_id is null and business_id is null and body='Useful review [x]')
     or not exists(select from public.enquiries where id=thread and business_id is null and customer_id is null and product_id is null and product_removed)
     or (select count(*) from public.enquiry_messages where enquiry_id=thread and sender_id is null)<>2 then raise exception 'fixture history'; end if;
  exception when others then insert into audit_fail values(seed,sqlstate); end;
 end loop;
end $audit$;
do $role_check$
declare a uuid:=gen_random_uuid(); subject uuid:=gen_random_uuid(); observer uuid:=gen_random_uuid(); cid uuid;
begin
 insert into auth.users(id,email) select id,id||'@example.invalid' from unnest(array[a,subject,observer]) f(id);
 update public.profiles set role='admin' where id=a;
 insert into public.complaints(reporter_id,target_type,target_id,reason,details) values(subject,'product',gen_random_uuid(),'other','Role fixture') returning id into cid;
 perform set_config('request.jwt.claim.sub',observer::text,true);
 set local role authenticated;
 if exists(select from public.complaints where id=cid) then raise exception 'cross-user complaint'; end if;
 reset role;
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 if not exists(select from public.complaints where id=cid) then raise exception 'admin complaint read'; end if;
 reset role;
 update public.profiles set role='customer' where id=a;
 set local role authenticated;
 if exists(select from public.complaints where id=cid) then raise exception 'demoted admin complaint read'; end if;
 reset role;
 update public.profiles set role='admin' where id=a;
 perform public.begin_account_deletion(a);
 delete from auth.users where id=a;
 if exists(select from public.profiles where id=a) then raise exception 'disposable admin remained'; end if;
 perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
 perform set_config('request.jwt.claim.role','authenticated',true);
 set local role authenticated;
 begin
   perform public.check_rest_account();
   raise exception 'deleted subject passed REST hook';
 exception when sqlstate 'PT401' then null; end;
 reset role;
end $role_check$;
select 'Retained synthetic contact in detached complaint: '||count(*) from public.complaints where reporter_id is null and concat_ws(' ',details,admin_note,reply,guest_email) like '%fixture@example.invalid%';
select 'Seed failures: ' || coalesce(string_agg(seed::text||'/'||state,','),'none') from audit_fail;
do $verify$ begin
 if exists(select from audit_fail) then raise exception 'Seed assertions failed'; end if;
end $verify$;
rollback;