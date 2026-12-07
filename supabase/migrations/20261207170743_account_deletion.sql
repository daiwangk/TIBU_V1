-- Preserve conversation and review history while detaching deleted identities.
alter table public.enquiries
  alter column customer_id drop not null,
  alter column business_id drop not null,
  drop constraint enquiries_customer_id_fkey,
  drop constraint enquiries_business_id_fkey,
  add foreign key (customer_id) references public.profiles(id) on delete set null,
  add foreign key (business_id) references public.businesses(id) on delete set null;

alter table public.enquiry_messages
  alter column sender_id drop not null,
  drop constraint enquiry_messages_sender_id_fkey,
  add foreign key (sender_id) references public.profiles(id) on delete set null;

alter table public.reviews
  alter column user_id drop not null,
  alter column business_id drop not null,
  drop constraint reviews_user_id_fkey,
  drop constraint reviews_business_id_fkey,
  add foreign key (user_id) references public.profiles(id) on delete set null,
  add foreign key (business_id) references public.businesses(id) on delete set null;

alter table public.admin_actions
  alter column admin_id drop not null,
  drop constraint admin_actions_admin_id_fkey,
  add foreign key (admin_id) references public.profiles(id) on delete set null;

alter table public.businesses
  drop constraint businesses_approved_by_fkey,
  add foreign key (approved_by) references public.profiles(id) on delete set null;

create or replace function public.tg_reviews_before()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_privileged() then
    new.user_id := auth.uid();
    if tg_op = 'UPDATE' then new.business_id := old.business_id; end if;
  end if;
  if new.user_id is null then
    new.reviewer_name := 'Deleted user';
  else
    select coalesce(nullif(split_part(btrim(full_name), ' ', 1), ''), 'Tibu user')
      into new.reviewer_name from public.profiles where id = new.user_id;
    new.reviewer_name := coalesce(new.reviewer_name, 'Tibu user');
  end if;
  return new;
end $$;

-- The surviving participant retains read access under the existing SELECT policies.
-- Neither participant can write to an archived thread.
alter policy enquiries_update_status on public.enquiries
  using (customer_id is not null and business_id is not null
    and (customer_id = auth.uid() or public.owns_business(business_id)))
  with check (customer_id is not null and business_id is not null
    and (customer_id = auth.uid() or public.owns_business(business_id)));

alter policy enquiry_messages_insert on public.enquiry_messages
  with check (
    sender_id = auth.uid() and exists (
      select 1 from public.enquiries e
      where e.id = enquiry_id and e.customer_id is not null and e.business_id is not null
        and (e.customer_id = auth.uid() or public.owns_business(e.business_id))
    )
  );

create or replace function public.my_enquiries(p_as text default 'customer')
returns table (enquiry_id uuid, business_id uuid, business_name text, customer_name text,
               product_id uuid, product_name text, last_message text, last_message_at timestamptz,
               unread int, status public.enquiry_status)
language sql stable security definer set search_path = '' as $$
  select e.id, b.id, coalesce(b.name, 'Deleted user'),
         case when e.customer_id is null then 'Deleted user' else coalesce(pr.full_name, 'Customer') end,
         p.id, p.name,
         (select m.body from public.enquiry_messages m where m.enquiry_id = e.id
          order by m.created_at desc, m.id desc limit 1),
         e.last_message_at,
         (select count(*)::int from public.enquiry_messages m
          where m.enquiry_id = e.id and m.sender_id is distinct from auth.uid() and m.read_at is null),
         e.status
    from public.enquiries e
    left join public.businesses b on b.id = e.business_id
    left join public.profiles pr on pr.id = e.customer_id
    left join public.products p on p.id = e.product_id
   where (p_as = 'customer' and e.customer_id = auth.uid())
      or (p_as = 'seller' and b.owner_id = auth.uid())
   order by e.last_message_at desc;
$$;

create or replace function public.mark_enquiry_read(p_enquiry uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.enquiries e where e.id = p_enquiry
    and (e.customer_id = auth.uid() or public.owns_business(e.business_id))) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  update public.enquiry_messages set read_at = now()
   where enquiry_id = p_enquiry and sender_id is distinct from auth.uid() and read_at is null;
  update public.notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and payload->>'enquiry_id' = p_enquiry::text;
end $$;

create or replace function public.unread_counts()
returns table (notifications int, enquiries int)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.notifications where user_id = auth.uid() and read_at is null),
    (select count(*)::int from public.enquiry_messages m
     join public.enquiries e on e.id = m.enquiry_id
     left join public.businesses b on b.id = e.business_id
     where m.read_at is null and m.sender_id is distinct from auth.uid()
       and (e.customer_id = auth.uid() or b.owner_id = auth.uid()));
$$;

-- A removed profile also prevents uploads with an old access token.
create policy "active profile required for storage inserts" on storage.objects
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.profiles where id = (select auth.uid())));
create policy "active profile required for storage updates" on storage.objects
  as restrictive for update to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())))
  with check (exists (select 1 from public.profiles where id = (select auth.uid())));

-- The job survives a failed Storage or Auth call. Auth deletion cleans up
-- the job. The audit records completion time and a random event ID only.
create table public.account_deletion_jobs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_ids uuid[] not null
);
create table public.account_deletion_audit (
  id uuid primary key default gen_random_uuid(),
  deleted_at timestamptz not null default now()
);
alter table public.account_deletion_jobs enable row level security;
alter table public.account_deletion_audit enable row level security;
revoke all on public.account_deletion_jobs, public.account_deletion_audit from public, anon, authenticated;

create function public.account_deletion_available()
returns boolean language sql stable set search_path = '' as $$ select true $$;
revoke execute on function public.account_deletion_available() from public, anon;
grant execute on function public.account_deletion_available() to authenticated;

create function public.begin_account_deletion(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_role public.user_role;
  business_ids uuid[];
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('tibu.account_deletion', 0));
  if exists (select 1 from public.account_deletion_jobs where user_id = p_user) then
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
  insert into public.account_deletion_jobs values (p_user, business_ids);

  update public.notifications n
     set title = 'Deleted user replied'
   where n.type = 'enquiry_reply' and exists (
     select 1 from public.enquiries e where e.business_id = any(business_ids)
       and n.user_id = e.customer_id and n.payload->>'enquiry_id' = e.id::text
   );

  -- Detach attribution before the listing disappears. Orphaned reviews are
  -- retained in the database and hidden by reviews_read.
  update public.reviews set user_id = null
   where business_id = any(business_ids) and user_id is not null;
  delete from public.profiles where id = p_user;
end $$;

-- Read Storage metadata only. The Edge Function removes objects via Storage.
create function public.account_deletion_objects(p_user uuid)
returns table (bucket text, object_name text)
language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name
  from public.account_deletion_jobs j
  join storage.objects o on o.owner_id = j.user_id::text
    or (o.bucket_id = 'avatars' and split_part(o.name, '/', 1) = j.user_id::text)
    or (o.bucket_id = 'business-media' and public.try_uuid(split_part(o.name, '/', 1)) = any(j.business_ids))
  where j.user_id = p_user
  order by o.bucket_id, o.name
  limit 100;
$$;

create function public.tg_audit_account_deletion()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.account_deletion_jobs where user_id = old.id) then
    insert into public.account_deletion_audit default values;
  end if;
  return old;
end $$;

create trigger audit_self_service_account_deletion before delete on auth.users
  for each row execute function public.tg_audit_account_deletion();

revoke execute on function public.begin_account_deletion(uuid), public.account_deletion_objects(uuid),
  public.tg_audit_account_deletion() from public, anon, authenticated;
grant execute on function public.begin_account_deletion(uuid), public.account_deletion_objects(uuid)
  to service_role;
