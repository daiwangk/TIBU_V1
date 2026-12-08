-- The Auth API can delete the user while a previously issued JWT is still
-- signed and unexpired. Check that its subject still exists on every REST call.
create function public.check_rest_account()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated'
    and not exists (select 1 from auth.users where id = (select auth.uid())) then
    raise sqlstate 'PT401' using message = 'Account no longer exists';
  end if;
end $$;

revoke execute on function public.check_rest_account() from public;
grant execute on function public.check_rest_account() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'public.check_rest_account';
notify pgrst, 'reload config';

-- A deleted account cannot use an authenticated Storage endpoint or write
-- into its old paths. Public image URLs retain their normal anonymous access.
create policy "active account required on authenticated storage"
  on storage.objects as restrictive for all to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())))
  with check (exists (select 1 from public.profiles where id = (select auth.uid())));

-- A short-lived keyed fingerprint and count are sufficient for throttling.
create table public.account_deletion_limits (
  scope text not null check (scope in ('account', 'network')),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  attempts smallint not null,
  resets_at timestamptz not null,
  primary key (scope, fingerprint)
);
create index account_deletion_limits_expiry_idx on public.account_deletion_limits (resets_at);
alter table public.account_deletion_limits enable row level security;
revoke all on public.account_deletion_limits from public, anon, authenticated, service_role;

create function public.take_account_deletion_attempt(p_scope text, p_fingerprint text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  now_at timestamptz := statement_timestamp();
  max_attempts int := case when p_scope = 'account' then 5 else 20 end;
  attempts_left int;
  reset_at timestamptz;
begin
  delete from public.account_deletion_limits where resets_at <= now_at;
  insert into public.account_deletion_limits as limits (scope, fingerprint, attempts, resets_at)
  values (p_scope, p_fingerprint, 1, now_at + interval '15 minutes')
  on conflict (scope, fingerprint) do update
    set attempts = least(limits.attempts + 1, max_attempts + 1)
  returning max_attempts - limits.attempts, limits.resets_at into attempts_left, reset_at;

  if attempts_left >= 0 then return 0; end if;
  return greatest(1, ceil(extract(epoch from reset_at - now_at))::int);
end $$;

revoke execute on function public.take_account_deletion_attempt(text, text) from public, anon, authenticated;
grant execute on function public.take_account_deletion_attempt(text, text) to service_role;

-- Publish a counter without listing, owner, or account identifiers.
create table public.discovery_revision (
  id boolean primary key default true check (id),
  version bigint not null default 0
);
insert into public.discovery_revision default values;
alter table public.discovery_revision enable row level security;
revoke all on public.discovery_revision from public, anon, authenticated;
grant select on public.discovery_revision to anon, authenticated;
create policy "public catalog revisions" on public.discovery_revision for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.discovery_revision;

create function public.tg_discovery_business_removed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from removed_businesses where status = 'approved') then
    update public.discovery_revision set version = version + 1 where id;
  end if;
  return null;
end $$;

revoke execute on function public.tg_discovery_business_removed() from public, anon, authenticated;
create trigger discovery_business_removed after delete on public.businesses
  referencing old table as removed_businesses
  for each statement execute function public.tg_discovery_business_removed();
