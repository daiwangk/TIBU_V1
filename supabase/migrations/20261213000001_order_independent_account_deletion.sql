begin;

-- Record a removed product separately from an enquiry that never had one.
alter table public.enquiries add column product_removed boolean not null default false;

create function public.tg_enquiry_product_removed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.product_id is not null then
    new.product_removed := false;
  elsif old.product_id is not null then
    new.product_removed := true;
    update public.notifications
       set payload = payload || jsonb_build_object('product_unavailable', true)
     where type in ('enquiry_new', 'enquiry_reply') and payload->>'enquiry_id' = old.id::text;
  else
    new.product_removed := old.product_removed;
  end if;
  return new;
end $$;

revoke execute on function public.tg_enquiry_product_removed() from public, anon, authenticated, service_role;
create trigger enquiry_product_removed before insert or update of product_id, product_removed
  on public.enquiries for each row execute function public.tg_enquiry_product_removed();

create or replace function public.my_enquiries(p_as text default 'customer')
returns table (enquiry_id uuid, business_id uuid, business_name text, customer_name text,
               product_id uuid, product_name text, last_message text, last_message_at timestamptz,
               unread int, status public.enquiry_status)
language sql stable security definer set search_path = '' as $$
  select e.id, b.id, coalesce(b.name, 'Deleted user'),
         case when e.customer_id is null then 'Deleted user' else coalesce(pr.full_name, 'Customer') end,
         p.id, case when e.product_removed then 'Product no longer available' else p.name end,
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

create or replace function public.tg_enquiry_message_after()
returns trigger language plpgsql security definer set search_path = '' as $$
declare e record;
begin
  select q.id, q.customer_id, b.owner_id, b.name as business_name, q.product_removed
    into e
    from public.enquiries q join public.businesses b on b.id = q.business_id
   where q.id = new.enquiry_id;

  update public.enquiries set last_message_at = new.created_at, status = 'open'
   where id = new.enquiry_id;

  if new.sender_id = e.customer_id then
    insert into public.notifications (user_id, type, title, body, link, payload)
    values (e.owner_id, 'enquiry_new', 'New enquiry', left(new.body, 140),
            '/seller/enquiries/' || e.id, jsonb_build_object('enquiry_id', e.id, 'product_unavailable', e.product_removed));
  else
    insert into public.notifications (user_id, type, title, body, link, payload)
    values (e.customer_id, 'enquiry_reply', e.business_name || ' replied', left(new.body, 140),
            '/enquiries/' || e.id, jsonb_build_object('enquiry_id', e.id, 'product_unavailable', e.product_removed));
  end if;
  return null;
end $$;

create or replace function public.begin_account_deletion(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_role public.user_role;
  business_ids uuid[];
  product_ids uuid[];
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

  -- Lock the parents before gathering references so new dependent rows cannot
  -- appear between detachment and the existing cascade.
  select array(select id from public.businesses where owner_id = p_user order by id for update)
    into business_ids;
  select array(select id from public.products where business_id = any(business_ids) order by id for update)
    into product_ids;
  insert into public.account_deletion_jobs (subject_key, media_keys)
    values (account_key, array(select public.account_deletion_fingerprint('media', unnest(business_ids))));

  update public.notifications n
     set title = 'Deleted user replied'
   where n.type = 'enquiry_reply' and exists (
     select 1 from public.enquiries e where e.business_id = any(business_ids)
       and n.user_id = e.customer_id and n.payload->>'enquiry_id' = e.id::text
   );
  -- Resolve converging SET NULL and CASCADE paths while their parent rows
  -- still exist. Retained rows with multiple links are updated once.
  update public.enquiries e
     set customer_id = case when e.customer_id = p_user then null else e.customer_id end,
         business_id = case when e.business_id = any(business_ids) then null else e.business_id end,
         product_id = case when e.product_id = any(product_ids) then null else e.product_id end
   where e.customer_id = p_user or e.business_id = any(business_ids) or e.product_id = any(product_ids);

  update public.reviews r
     set user_id = null,
         business_id = case when r.business_id = any(business_ids) then null else r.business_id end
   where r.user_id = p_user or r.business_id = any(business_ids);

  update public.admin_actions a
     set admin_id = case when a.admin_id = p_user then null else a.admin_id end,
         business_id = case when a.business_id = any(business_ids) then null else a.business_id end
   where a.admin_id = p_user or a.business_id = any(business_ids);

  update public.businesses set approved_by = null
   where approved_by = p_user and owner_id <> p_user;

  delete from public.contact_events
   where user_id = p_user or business_id = any(business_ids);
  update public.contact_events set product_id = null where product_id = any(product_ids);

  delete from public.profiles where id = p_user;
end $$;

commit;
