-- Disposable dev accounts and notifications never commit. Run as database owner.
begin;
do $test$
declare
 a uuid:=gen_random_uuid(); z uuid:=gen_random_uuid(); seller uuid:=gen_random_uuid();
 buyer uuid:=gen_random_uuid(); off_user uuid:=gen_random_uuid(); far_user uuid:=gen_random_uuid();
 no_area uuid:=gen_random_uuid(); shop uuid:=gen_random_uuid(); actor uuid; token uuid;
 url text:='/admin/applications/'||shop; version_text text;
begin
 assert pg_get_functiondef('public.submit_business_for_review(text)'::regprocedure) ilike '%for update%';
 assert not has_function_privilege('authenticated','public.submit_business_for_review_unchecked()','execute');
 assert not has_table_privilege('authenticated','tibu_alerts.approvals','select');
 foreach actor in array array[a,z,seller,buyer,off_user,far_user,no_area] loop
   insert into auth.users(id,email) values(actor,actor||'@example.invalid');
 end loop;
 update public.profiles set role='admin' where id in(a,z);
 update public.profiles set role='seller' where id=seller;
 update public.profiles set home_lat=10,home_lng=case when id=far_user then 11 else 10 end,
   notify_digest=id<>off_user,created_at=now()-interval '4 days' where id in (buyer,far_user,off_user);
 update tibu_alerts.preferences set changed_at=now()-interval '4 days' where user_id in (buyer,far_user,off_user);
 insert into public.businesses(id,owner_id,slug,name,lat,lng) values(shop,seller,'fixture-'||shop,'Fixture studio',10,10);
 perform set_config('request.jwt.claim.sub',seller::text,true);
 select consent_version into version_text from public.grievance_config();
 begin
   perform public.submit_business_for_review(version_text);
   raise exception 'incomplete submission accepted';
 exception when raise_exception then
   if sqlerrm <> 'incomplete_application:category,description,logo,instagram_handle,contacts,at_least_one_product' then raise; end if;
 end;
 assert (select status='draft' and name='Fixture studio' from public.businesses where id=shop);
 assert not exists(select from public.content_consents where target_id=shop);
 assert not exists(select from public.notifications where link=url);
 update public.businesses set category_id=(select min(id) from public.categories),description='Sample',
   instagram_handle='sample',logo_url='/sample.webp' where id=shop;
 update public.businesses set status='rejected', rejection_reason='Please add contact information.' where id=shop;
 begin
   perform public.submit_business_for_review(version_text);
   raise exception 'incomplete resubmission accepted';
 exception when raise_exception then
   if sqlerrm <> 'incomplete_application:contacts,at_least_one_product' then raise; end if;
 end;
 assert (select status='rejected' and rejection_reason='Please add contact information.' from public.businesses where id=shop);
 assert not exists(select from public.notifications where link=url);
 update public.businesses set status='draft', rejection_reason=null where id=shop;
 insert into public.business_contacts values(shop,'9000000000','9000000000',now());
 insert into public.products(business_id,name,price_paise) values(shop,'Sample',10000);
 perform public.submit_business_for_review(version_text);
 begin
   perform public.submit_business_for_review(version_text);
   raise exception 'duplicate submission accepted';
 exception when others then if sqlerrm not like 'invalid_status:%' then raise; end if;
 end;
 assert (select count(*) from public.notifications where link=url)=(select count(*) from public.profiles where role='admin');
 begin
   insert into public.notifications(user_id,type,title,link,payload)
     select user_id,type,title,link,payload from public.notifications where link=url and user_id=a;
   raise exception 'event delivered twice';
 exception when unique_violation then null;
 end;
 assert not exists(select from public.notifications where link=url and (body like '%900000%' or title like '%Fixture%'));
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 assert (select count(*) from public.notifications where link=url)=1;
 update public.notifications set read_at=now() where link=url;
 reset role;
 assert exists(select from public.notifications where link=url and user_id=z and read_at is null);
 perform public.admin_set_business_status(shop,'rejected','Please update the shop description.');
 perform set_config('request.jwt.claim.sub',seller::text,true);
 perform public.submit_business_for_review(version_text);
 assert (select count(*) from public.notifications where link=url and user_id=z)=2;
 assert exists(select from public.notifications where link=url and user_id=a and payload->>'resubmitted'='true');
 update public.profiles set role='customer' where id=z;
 perform set_config('request.jwt.claim.sub',z::text,true);
 set local role authenticated;
 assert not exists(select from public.notifications where link=url);
 assert not exists(select from public.businesses where id=shop);
 assert not has_function_privilege('authenticated','public.job_new_business_digest(double precision)','execute');
 reset role;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.admin_set_business_status(shop,'approved');
 assert (select count(*) from public.notifications where user_id=seller and type in ('business_approved','business_rejected'))=2;
 -- Simulate a missed schedule, without consuming any real queued events.
 delete from tibu_alerts.runs where day=(clock_timestamp() at time zone 'Asia/Kolkata')::date;
 delete from tibu_alerts.approvals where business_id<>shop;
 update tibu_alerts.approvals set approved_at=now()-interval '3 days' where business_id=shop;
 begin
   perform public.job_new_business_digest(5);
   raise exception 'simulate failed delivery' using errcode='P9998';
 exception when sqlstate 'P9998' then null;
 end;
 assert exists(select from tibu_alerts.approvals where business_id=shop);
 assert not exists(select from public.notifications where user_id=buyer);
 perform public.job_new_business_digest(5);
 assert public.job_new_business_digest(5)=0;
 assert (select count(*) from public.notifications where user_id=buyer and type='digest_new_businesses')=1;
 assert not exists(select from public.notifications where user_id in(off_user,far_user,no_area) and type='digest_new_businesses');
 select split_part(link,'=',2)::uuid into strict token from public.notifications where user_id=buyer;
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 set local role authenticated;
 assert (select count(*) from public.nearby_digest_shops(token))=1;
 perform set_config('request.jwt.claim.sub',z::text,true);
 assert (select count(*) from public.nearby_digest_shops(token))=0;
 reset role;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.admin_set_business_status(shop,'unpublished','Please update the example.');
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 assert not exists(select from public.nearby_digest_shops(token));
 assert exists(select from public.notifications where user_id=seller and type='business_unpublished');
 insert into tibu_alerts.approvals values(shop,now());
 delete from tibu_alerts.runs where day=(clock_timestamp() at time zone 'Asia/Kolkata')::date;
 assert public.job_new_business_digest(5)=0;
 assert (select count(*) from public.notifications where user_id=buyer)=1;
 assert not exists(select from public.notifications where link=url and user_id=z);
end $test$;
select 'F5I application and digest checks passed' as result;
rollback;
