-- Keep the existing cron schedule and function signature. Queue each first approval
-- transactionally. A late commit stays queued even if its approved_at is older.
create schema if not exists tibu_alerts;
revoke all on schema tibu_alerts from public, anon, authenticated;
create table tibu_alerts.approvals (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  approved_at timestamptz not null
);
create table tibu_alerts.preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  changed_at timestamptz not null
);
create table tibu_alerts.runs (day date primary key);
alter table tibu_alerts.approvals enable row level security;
alter table tibu_alerts.preferences enable row level security;
alter table tibu_alerts.runs enable row level security;
revoke all on all tables in schema tibu_alerts from public, anon, authenticated;

create function tibu_alerts.enqueue() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and new.approved_at is not null and
      (tg_op = 'INSERT' or old.approved_at is null) then
    insert into tibu_alerts.approvals values(new.id,new.approved_at) on conflict do nothing;
  end if;
  return new;
end $$;
create trigger first_public_approval after insert or update of status, approved_at on public.businesses
  for each row execute function tibu_alerts.enqueue();

create function tibu_alerts.preference_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into tibu_alerts.preferences values(new.id,clock_timestamp())
    on conflict(user_id) do update set changed_at = excluded.changed_at;
  return new;
end $$;
create trigger digest_preference_change after update of notify_digest,home_lat,home_lng on public.profiles
  for each row when ((old.notify_digest,old.home_lat,old.home_lng) is distinct from
                     (new.notify_digest,new.home_lat,new.home_lng))
  execute function tibu_alerts.preference_change();
revoke execute on all functions in schema tibu_alerts from public, anon, authenticated;

-- Seed only the unprocessed interval on upgrade. No cron dependency on fresh installs.
do $$
declare last_run timestamptz;
begin
  if to_regclass('cron.job_run_details') is not null then
    execute $q$select max(d.start_time) from cron.job_run_details d join cron.job j using(jobid)
      where j.jobname='tibu-new-business-digest' and d.status='succeeded'$q$ into last_run;
  end if;
  insert into tibu_alerts.approvals
    select id,approved_at from public.businesses
    where status='approved' and approved_at > coalesce(last_run,now()-interval '24 hours')
    on conflict do nothing;
  if last_run is not null then
    insert into tibu_alerts.runs values ((last_run at time zone 'Asia/Kolkata')::date);
  end if;
end $$;

create or replace function public.job_new_business_digest(p_radius_km double precision default 5)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if p_radius_km is distinct from 5 then raise exception 'digest_radius_must_be_5'; end if;
  insert into tibu_alerts.runs values ((clock_timestamp() at time zone 'Asia/Kolkata')::date)
    on conflict do nothing;
  if not found then return 0; end if;

  with batch as (
    delete from tibu_alerts.approvals returning *
  ), matches as (
    select p.id, gen_random_uuid() as token, count(*) as total,
           jsonb_agg(b.id order by b.approved_at desc,b.id) as shops
    from batch a join public.businesses b on b.id=a.business_id and b.status='approved'
    join public.profiles p on p.notify_digest and p.home_location is not null
      and extensions.st_dwithin(b.location,p.home_location,5000)
    left join tibu_alerts.preferences pref on pref.user_id=p.id
    where a.approved_at >= greatest(p.created_at,pref.changed_at)
    group by p.id
  )
  insert into public.notifications(user_id,type,title,body,link,payload)
  select id,'digest_new_businesses',total || case when total=1 then ' new business nearby' else ' new businesses nearby' end,
    'Within 5 km of your saved area.', '/notifications?digest=' || token,
    jsonb_build_object('count',total,'shops',shops)
  from matches;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.job_new_business_digest(double precision) from public,anon,authenticated;

-- Only the recipient can resolve the link. Recheck visibility and saved radius at read time.
create function public.nearby_digest_shops(p_token uuid)
returns table(slug text,name text,locality text) language sql stable security invoker set search_path = '' as $$
  select b.slug,b.name,b.locality from public.notifications n
  join public.profiles p on p.id=n.user_id
  cross join lateral jsonb_array_elements_text(n.payload->'shops') with ordinality as x(id,ord)
  join public.businesses b on b.id=x.id::uuid
  where n.user_id=auth.uid() and n.type='digest_new_businesses'
    and n.link='/notifications?digest=' || p_token and b.status='approved'
    and p.notify_digest and extensions.st_dwithin(b.location,p.home_location,5000)
  order by x.ord
$$;
revoke all on function public.nearby_digest_shops(uuid) from public,anon;
grant execute on function public.nearby_digest_shops(uuid) to authenticated;
