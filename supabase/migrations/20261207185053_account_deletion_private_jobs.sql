begin;

-- The earlier queue uses UUIDs. Drain existing work before changing its keys.
lock table public.account_deletion_jobs in access exclusive mode;
do $$
begin
  if exists (select 1 from public.account_deletion_jobs) then
    raise exception 'Finish pending account deletions before migrating the queue';
  end if;
end $$;

create table public.account_deletion_key (
  id boolean primary key default true check (id),
  secret bytea not null
);
alter table public.account_deletion_key enable row level security;
revoke all on public.account_deletion_key from public, anon, authenticated, service_role;
insert into public.account_deletion_key (secret) values (extensions.gen_random_bytes(32));

create function public.account_deletion_fingerprint(p_scope text, p_id uuid)
returns bytea language sql stable security definer set search_path = '' as $$
  select extensions.hmac(convert_to(p_scope || ':' || p_id::text, 'UTF8'), secret, 'sha256')
  from public.account_deletion_key where id;
$$;
revoke execute on function public.account_deletion_fingerprint(text, uuid)
  from public, anon, authenticated, service_role;

alter table public.account_deletion_jobs rename to account_deletion_legacy_jobs;
revoke all on public.account_deletion_legacy_jobs from public, anon, authenticated, service_role;
create table public.account_deletion_jobs (
  subject_key bytea primary key,
  media_keys bytea[] not null
);
alter table public.account_deletion_jobs enable row level security;
revoke all on public.account_deletion_jobs from public, anon, authenticated, service_role;

create or replace function public.begin_account_deletion(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_role public.user_role;
  business_ids uuid[];
  account_key bytea := public.account_deletion_fingerprint('account', p_user);
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('tibu.account_deletion', 0));
  if exists (select 1 from public.account_deletion_jobs where subject_key = account_key) then
    return;
  end if;
  select role into target_role from public.profiles where id = p_user for update;
  if not found then
    raise exception 'profile_missing' using errcode = 'P0002';
  end if;
  if target_role = 'admin' and not exists (
    select 1 from public.profiles where role = 'admin' and id <> p_user
  ) then
    raise exception 'last_admin' using errcode = '23514';
  end if;

  select array(select id from public.businesses where owner_id = p_user order by id)
    into business_ids;
  insert into public.account_deletion_jobs (subject_key, media_keys)
    values (account_key, array(select public.account_deletion_fingerprint('media', unnest(business_ids))));

  update public.notifications n
     set title = 'Deleted user replied'
   where n.type = 'enquiry_reply' and exists (
     select 1 from public.enquiries e where e.business_id = any(business_ids)
       and n.user_id = e.customer_id and n.payload->>'enquiry_id' = e.id::text
   );
  update public.reviews set user_id = null
   where business_id = any(business_ids) and user_id is not null;
  delete from public.profiles where id = p_user;
end $$;

create or replace function public.account_deletion_objects(p_user uuid)
returns table (bucket text, object_name text)
language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name
  from public.account_deletion_jobs j
  join storage.objects o on o.owner_id = p_user::text
    or (o.bucket_id = 'avatars' and split_part(o.name, '/', 1) = p_user::text)
    or (o.bucket_id = 'business-media'
        and public.account_deletion_fingerprint('media', public.try_uuid(split_part(o.name, '/', 1))) = any(j.media_keys))
  where j.subject_key = public.account_deletion_fingerprint('account', p_user)
  order by o.bucket_id, o.name
  limit 100;
$$;

create or replace function public.tg_audit_account_deletion()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.account_deletion_jobs where subject_key = public.account_deletion_fingerprint('account', old.id);
  if found then
    insert into public.account_deletion_audit default values;
  end if;
  return old;
end $$;

commit;
