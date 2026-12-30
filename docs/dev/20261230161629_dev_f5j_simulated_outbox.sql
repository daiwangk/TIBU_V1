-- Development pilot only. No network transport or browser privileges.
create schema tibu_mail;
revoke all on schema tibu_mail from public, anon, authenticated, service_role;
create table tibu_mail.control(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into tibu_mail.control default values;
create table tibu_mail.recipients(
 id uuid primary key references auth.users on delete cascade,
 address_hash bytea not null, suppressed boolean not null default false
);
create table tibu_mail.messages(
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null, shop uuid not null references public.businesses on delete cascade,
 recipient uuid not null references tibu_mail.recipients on delete cascade,
 variant text not null check(variant in ('new','resubmitted','receipt','approved','corrections','unpublished','republished')),
 target public.business_status not null,
 created_at timestamptz not null default clock_timestamp(),
 due timestamptz not null default clock_timestamp(),
 attempts int not null default 0 check(attempts between 0 and 5),
 state text not null default 'queued' check(state in ('queued','leased','retry','simulated','cancelled','failed','quarantined')),
 lease uuid, accepted_at timestamptz, provider_id text unique, last_error text,
 unique(event_id,recipient,variant)
);
create index on tibu_mail.messages(shop);
create index on tibu_mail.messages(recipient);
create index on tibu_mail.messages(due) where state in ('queued','leased','retry');
alter table tibu_mail.control enable row level security;
alter table tibu_mail.recipients enable row level security;
alter table tibu_mail.messages enable row level security;
revoke all on all tables in schema tibu_mail from public, anon, authenticated, service_role;

create function tibu_mail.eligible(who uuid, shop_id uuid, admin_mail boolean)
returns boolean language sql stable set search_path='' as $$
 select exists (
 select from tibu_mail.recipients r join auth.users u on u.id=r.id
 join public.profiles p on p.id=u.id join public.businesses b on b.id=shop_id
 where r.id=who and not r.suppressed and u.email_confirmed_at is not null
 and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<=now()
 and r.address_hash=sha256(convert_to(lower(u.email),'UTF8'))
 and case when admin_mail then p.role='admin' and b.owner_id<>p.id
 else p.role='seller' and b.owner_id=p.id end);
$$;

create function tibu_mail.render(kind text, shop_id uuid)
returns table(subject text,plain text,html text) language sql immutable strict set search_path='' as $$
 with copy(k,title,body,cta) as (values
  ('new','New seller application to review','A seller has submitted a shop for review. Sign in to check the application and supporting details.','Review application'),
  ('resubmitted','A seller has resubmitted an application','An updated shop application is ready. Review the current details before deciding.','Review changes'),
  ('receipt','We received your seller application','Your application is in the review queue. You can check its progress from your seller dashboard.','Check status'),
  ('approved','Your TIBU shop is approved','Your shop has passed review. Check your published details and confirm your listings are up to date.','View my shop'),
  ('corrections','Your application needs changes','Open your application to see the reviewer’s feedback. Update the requested details and submit again when ready.','Review feedback'),
  ('unpublished','Your shop is no longer visible','Your shop is hidden from discovery. Sign in to review its status and the available next steps.','Check shop status'),
  ('republished','Your TIBU shop is published','Your shop is available for discovery. Review your listings and current availability.','View my shop')
 ), content as (
 select *, 'https://dev.thetibu.in'||case when k in ('new','resubmitted')
 then '/admin/applications/'||shop_id::text else '/seller' end as link,
 case when k in ('new','resubmitted') then 'You receive application updates as a TIBU reviewer.'
 else 'You receive these updates about your seller account.' end as reason
 from copy where k=kind)
 select title, concat_ws(chr(10),title,body,cta,link,reason),
 '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#fffaf4;color:#38192d;font:16px/1.6 Arial,sans-serif"><main style="max-width:600px;margin:auto;padding:24px"><b style="color:#5a2348">TIBU</b><h1 style="font-size:24px">'||
 title||'</h1><p>'||replace(body,'&','&amp;')||'</p><p><a style="display:inline-block;padding:12px 20px;background:#5a2348;color:white;border-radius:12px" href="'||
 link||'">'||cta||'</a></p><p style="overflow-wrap:anywhere">'||link||'</p><p>'||reason||'</p></main></body></html>'
 from content;
$$;

create function tibu_mail.enqueue(e uuid, b uuid, owner_id uuid, prev public.business_status, dest public.business_status)
returns void language plpgsql set search_path='' as $$
declare kind text;
begin
 if prev=dest then return; end if;
 update tibu_mail.messages set state='cancelled',lease=null,last_error='superseded'
 where shop=b and state in ('queued','leased','retry') and event_id<>e;
 if not (select enabled from tibu_mail.control) then return; end if;
 kind:=case
 when prev in ('draft','rejected') and dest='pending' then 'receipt'
 when prev='pending' and dest='approved' then 'approved'
 when prev='pending' and dest='rejected' then 'corrections'
 when prev='approved' and dest='unpublished' then 'unpublished'
 when prev in ('unpublished','rejected') and dest='approved' then 'republished' end;
 if kind is null then return; end if;
 insert into tibu_mail.messages(event_id,shop,recipient,variant,target)
 select e,b,owner_id,kind,dest where tibu_mail.eligible(owner_id,b,false)
 on conflict do nothing;
 if kind='receipt' then
 insert into tibu_mail.messages(event_id,shop,recipient,variant,target)
 select e,b,r.id,case when prev='draft' then 'new' else 'resubmitted' end,dest
 from tibu_mail.recipients r where tibu_mail.eligible(r.id,b,true) on conflict do nothing;
 end if;
end $$;

CREATE OR REPLACE FUNCTION public.notify_application_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare event_id uuid := gen_random_uuid();
begin
  insert into public.notifications(user_id,type,title,body,link,payload)
  select a.id, 'system',
    case when old.status = 'rejected' then 'Seller application resubmitted' else 'New seller application' end,
    'Open the application to review the shop.', '/admin/applications/' || new.id,
    jsonb_build_object('applicationEvent', event_id, 'resubmitted', old.status = 'rejected')
  from (select id from public.profiles where role = 'admin' order by id for share) a;
  perform tibu_mail.enqueue(event_id,new.id,new.owner_id,old.status,new.status);
  return new;
end $function$;

create function tibu_mail.moderated() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform tibu_mail.enqueue(gen_random_uuid(),new.id,new.owner_id,old.status,new.status);
 return new;
end $$;
create trigger mail_moderated after update of status on public.businesses for each row
 when (old.status<>new.status and not (old.status in ('draft','rejected') and new.status='pending'))
 execute function tibu_mail.moderated();

create function tibu_mail.claim() returns uuid language plpgsql set search_path='' as $$
declare token uuid:=gen_random_uuid();
begin
 if not exists(select from tibu_mail.control where enabled) then return null; end if;
 with batch as (select id from tibu_mail.messages where state in ('queued','retry','leased')
 and due<=clock_timestamp() order by due,id limit 20 for update skip locked)
 update tibu_mail.messages m set
 state=case when attempts>=5 or created_at<now()-interval '23 hours' then 'quarantined' else 'leased' end,
 lease=token, attempts=least(5,attempts+1),due=clock_timestamp()+interval '2 minutes'
 from batch where m.id=batch.id;
 return token;
end $$;

-- Closed simulator. No provider request is possible in this release.
create function tibu_mail.process(token uuid, outcome text default 'accepted', retry_seconds int default 0)
returns void language plpgsql set search_path='' as $$
declare m tibu_mail.messages; email record; delay_seconds int;
begin
 if not exists(select from tibu_mail.control where enabled for share) then return; end if;
 if outcome in ('unauthorized','domain_error') then
 update tibu_mail.control set enabled=false; return;
 end if;
 for m in select * from tibu_mail.messages where state='leased' and lease=token
 and due>clock_timestamp() for update skip locked loop
 if not exists(select from public.businesses where id=m.shop and status=m.target)
 or not tibu_mail.eligible(m.recipient,m.shop,m.variant in ('new','resubmitted')) then
 update tibu_mail.messages set state='cancelled',lease=null,last_error='ineligible' where id=m.id;
 continue;
 end if;
 select * into strict email from tibu_mail.render(m.variant,m.shop);
 if outcome='accepted' and length(email.html)>0 and length(email.plain)>0 then
 update tibu_mail.messages set state='simulated',provider_id='sim/'||m.id,accepted_at=clock_timestamp(),
 lease=null,last_error=null where id=m.id;
 elsif outcome in ('429','5xx','timeout') and m.attempts<5 then
 delay_seconds:=greatest(retry_seconds,(array[60,300,1200,3600])[m.attempts]+floor(random()*10)::integer);
 update tibu_mail.messages set state='retry',lease=null,last_error=outcome,
 due=clock_timestamp()+make_interval(secs=>delay_seconds) where id=m.id;
 else
 update tibu_mail.messages set state=case when outcome='timeout' then 'quarantined' else 'failed' end,
 lease=null,last_error='terminal' where id=m.id;
 end if;
 end loop;
end $$;

create procedure tibu_mail.tick() language plpgsql as $$
declare token uuid;
begin
 token:=tibu_mail.claim();
 commit;
 perform tibu_mail.process(token);
 delete from tibu_mail.messages where state in ('simulated','failed','cancelled') and created_at<now()-interval '30 days';
end $$;
revoke all on all routines in schema tibu_mail from public, anon, authenticated, service_role;
select cron.schedule('tibu-f5j-simulation','* * * * *','call tibu_mail.tick()');
