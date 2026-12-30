begin;
do $$
declare seller uuid:=gen_random_uuid(); reviewer uuid:=gen_random_uuid(); shop_id uuid:=gen_random_uuid(); token uuid; e uuid; dest text; i int;
begin
 if has_schema_privilege('anon','tibu_mail','usage') or has_schema_privilege('authenticated','tibu_mail','usage') then raise exception 'permissions'; end if;
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 (seller,seller||'@example.invalid',now(),'{"signup_as":"seller"}'),
 (reviewer,reviewer||'@example.invalid',now(),'{}');
 update public.profiles set role='admin' where id=reviewer;
 insert into tibu_mail.recipients(id,address_hash) select id,sha256(convert_to(email,'UTF8')) from auth.users where id in (seller,reviewer);
 insert into public.businesses(id,owner_id,name,slug) values(shop_id,seller,'QA rollback','qa-'||shop_id);
 update tibu_mail.control set enabled=true;
 foreach dest in array array['pending','rejected','pending','approved','unpublished','approved'] loop
 update public.businesses set status=dest::public.business_status where id=shop_id;
 if dest='pending' then
 select (payload->>'applicationEvent')::uuid into strict e from public.notifications where user_id=reviewer
 and (payload->>'applicationEvent')::uuid in (select event_id from tibu_mail.messages where shop=shop_id and state='queued');
 perform tibu_mail.enqueue(e,shop_id,seller,'draft'::public.business_status,'pending') where not exists(select from tibu_mail.messages where shop=shop_id and variant='resubmitted');
 end if;
 token:=tibu_mail.claim();
 perform tibu_mail.process(token);
 perform tibu_mail.process(token);
 end loop;
 if (select count(distinct variant) from tibu_mail.messages where shop=shop_id and state='simulated')<>7
 or (select count(*) from tibu_mail.messages where shop=shop_id)<>8 then raise exception 'variants or duplication'; end if;
 update public.businesses set status='unpublished' where id=shop_id;
 for i in 1..5 loop
 token:=tibu_mail.claim(); perform tibu_mail.process(token,'429',100);
 if i<5 and not exists(select from tibu_mail.messages where shop=shop_id and state='retry' and due>=now()+interval '100 seconds') then raise exception 'retry'; end if;
 update tibu_mail.messages set due=now() where state='retry' and shop=shop_id;
 end loop;
 if not exists(select from tibu_mail.messages where shop=shop_id and state='failed' and attempts=5) then raise exception 'max attempts'; end if;
 update public.businesses set status='approved' where id=shop_id;
 token:=tibu_mail.claim();
 update tibu_mail.recipients set suppressed=true where id=seller;
 perform tibu_mail.process(token);
 if not exists(select from tibu_mail.messages where shop=shop_id and state='cancelled' and last_error='ineligible') then raise exception 'suppression'; end if;
 perform tibu_mail.process(token,'domain_error');
 if tibu_mail.claim() is not null then raise exception 'switch'; end if;
end $$;
rollback;