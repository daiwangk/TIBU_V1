-- Grievance submissions and versioned seller content consent.
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  guest_email text,
  target_type text not null check (target_type in ('product', 'business', 'thread')),
  target_id uuid not null,
  reason text not null check (reason in ('misleading', 'rights', 'abuse', 'unsafe', 'other')),
  details text not null check (char_length(btrim(details)) between 1 and 2000),
  status text not null default 'new' check (status in ('new', 'in_review', 'resolved', 'rejected')),
  admin_note text check (char_length(admin_note) <= 2000),
  reply text check (char_length(reply) <= 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index complaints_queue_idx on public.complaints (status, created_at, id);
create index complaints_reporter_idx on public.complaints (reporter_id, created_at desc);
create table public.complaint_history (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references public.complaints(id),
  actor_id uuid references public.profiles(id) on delete set null,
  status text not null,
  admin_note text,
  reply text,
  created_at timestamptz not null default now()
);
create index complaint_history_complaint_idx on public.complaint_history (complaint_id, id desc);

create table public.complaint_submission_limits (
  actor_key text not null,
  ip_key text not null,
  request_id uuid not null,
  complaint_id uuid not null references public.complaints(id),
  created_at timestamptz not null default now(),
  primary key (actor_key, request_id)
);
create index complaint_submission_ip_idx on public.complaint_submission_limits (ip_key, created_at);
create index complaint_submission_created_idx on public.complaint_submission_limits (created_at);

alter table public.complaints enable row level security;
alter table public.complaint_history enable row level security;
alter table public.complaint_submission_limits enable row level security;
revoke all on public.complaints, public.complaint_history, public.complaint_submission_limits
  from public, anon, authenticated;
grant select on public.complaints, public.complaint_history to authenticated;
create policy complaints_admin_read on public.complaints for select to authenticated using (public.is_admin());
create policy complaint_history_admin_read on public.complaint_history for select to authenticated using (public.is_admin());

create function public.submit_complaint(
  p_reporter uuid, p_email text, p_target_type text, p_target_id uuid,
  p_reason text, p_details text, p_actor_key text, p_ip_key text, p_request uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if p_actor_key is null or p_ip_key is null or p_request is null
     or p_actor_key !~ '^[0-9a-f]{64}$' or p_ip_key !~ '^[0-9a-f]{64}$'
     or (p_reporter is null and (p_email is null or char_length(p_email) > 254
       or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')) then
    raise exception 'invalid_complaint' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(10931, hashtext(p_actor_key));
  select complaint_id into result from public.complaint_submission_limits
    where actor_key = p_actor_key and request_id = p_request;
  if found then return result; end if;

  perform pg_advisory_xact_lock(10932, hashtext(p_ip_key));
  if (select count(*) from public.complaint_submission_limits
      where actor_key = p_actor_key and created_at >= now() - interval '1 hour') >= 5
     or (select count(*) from public.complaint_submission_limits
         where ip_key = p_ip_key and created_at >= now() - interval '1 hour') >= 20 then
    raise exception 'complaint_rate_limited' using errcode = 'P0001';
  end if;

  if not coalesce(case p_target_type
    when 'product' then exists (
      select 1 from public.products p join public.businesses b on b.id = p.business_id
      where p.id = p_target_id and p.is_active and b.status = 'approved')
    when 'business' then exists (
      select 1 from public.businesses b where b.id = p_target_id and b.status = 'approved')
    when 'thread' then p_reporter is not null and exists (
      select 1 from public.enquiries e join public.businesses b on b.id = e.business_id
      where e.id = p_target_id and p_reporter in (e.customer_id, b.owner_id))
  end, false) then
    raise exception 'complaint_target_unavailable' using errcode = 'P0002';
  end if;

  insert into public.complaints (reporter_id, guest_email, target_type, target_id, reason, details)
    values (p_reporter, case when p_reporter is null then lower(btrim(p_email)) end,
            p_target_type, p_target_id, p_reason, btrim(p_details))
    returning id into result;
  insert into public.complaint_history (complaint_id, status) values (result, 'new');
  insert into public.complaint_submission_limits (actor_key, ip_key, request_id, complaint_id)
    values (p_actor_key, p_ip_key, p_request, result);
  return result;
end $$;
revoke all on function public.submit_complaint(uuid,text,text,uuid,text,text,text,text,uuid)
  from public, anon, authenticated;
grant execute on function public.submit_complaint(uuid,text,text,uuid,text,text,text,text,uuid)
  to service_role;

create function public.my_complaints(p_offset integer default 0)
returns table (id uuid, target_type text, reason text, status text, reply text, created_at timestamptz, resolved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.target_type, c.reason, c.status, c.reply, c.created_at, c.resolved_at
  from public.complaints c
  where c.reporter_id = auth.uid()
  order by c.created_at desc, c.id desc limit 20 offset greatest(p_offset, 0)
$$;

create function public.review_complaint(
  p_id uuid, p_status text, p_admin_note text, p_reply text, p_expected_revision bigint
) returns void language plpgsql security definer set search_path = '' as $$
declare previous public.complaints;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into previous from public.complaints where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_expected_revision is distinct from (
    select max(id) from public.complaint_history where complaint_id = p_id
  ) then raise exception 'complaint_changed' using errcode = '40001'; end if;

  update public.complaints set
    status = p_status,
    admin_note = nullif(btrim(p_admin_note), ''),
    reply = nullif(btrim(p_reply), ''),
    resolved_at = case when p_status in ('resolved', 'rejected') then
      case when previous.status = p_status then previous.resolved_at else now() end end
  where id = p_id;
  insert into public.complaint_history (complaint_id, actor_id, status, admin_note, reply)
    values (p_id, auth.uid(), p_status, nullif(btrim(p_admin_note), ''), nullif(btrim(p_reply), ''));
end $$;
revoke all on function public.my_complaints(integer), public.review_complaint(uuid,text,text,text,bigint)
  from public, anon;
grant execute on function public.my_complaints(integer), public.review_complaint(uuid,text,text,text,bigint)
  to authenticated;

create table public.content_consent_versions (
  version text primary key,
  wording text not null,
  draft boolean not null,
  active boolean not null
);
create unique index content_consent_one_active on public.content_consent_versions (active) where active;
insert into public.content_consent_versions values (
  '2026-12-07-draft-1',
  'I confirm that I own this content or have the necessary rights and permissions to provide it and allow Tibu to display it as part of the relevant listing. I am responsible for its accuracy and lawfulness.',
  true, true
);
create table public.content_consents (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  version text not null references public.content_consent_versions(version),
  target_type text not null check (target_type in ('business', 'product')),
  target_id uuid not null,
  accepted_at timestamptz not null default now()
);
create index content_consents_target_idx on public.content_consents (target_type, target_id, user_id, version);
alter table public.content_consent_versions enable row level security;
alter table public.content_consents enable row level security;
revoke all on public.content_consent_versions, public.content_consents from public, anon, authenticated;

create function public.grievance_config()
returns table (consent_version text, consent_text text, consent_draft boolean)
language sql stable security definer set search_path = '' as $$
  select version, wording, draft from public.content_consent_versions where active
$$;
revoke all on function public.grievance_config() from public;
grant execute on function public.grievance_config() to anon, authenticated;

create function public.require_content_consent(p_version text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_version is null or not exists (
    select 1 from public.content_consent_versions where active and version = p_version
  ) then raise exception 'content_consent_required' using errcode = '22023'; end if;
end $$;
revoke all on function public.require_content_consent(text) from public, anon, authenticated;

-- Preserve the existing checklist/readiness logic and make the old entry point private.
alter function public.submit_business_for_review() rename to submit_business_for_review_unchecked;
revoke all on function public.submit_business_for_review_unchecked() from public, anon, authenticated;

create function public.submit_business_for_review(p_consent_version text)
returns public.business_status language plpgsql security definer set search_path = '' as $$
declare v_business uuid; result public.business_status;
begin
  perform public.require_content_consent(p_consent_version);
  select id into v_business from public.businesses where owner_id = auth.uid() for update;
  result := public.submit_business_for_review_unchecked();
  insert into public.content_consents (user_id, version, target_type, target_id)
    values (auth.uid(), p_consent_version, 'business', v_business);
  return result;
end $$;

-- Availability toggles still use the existing owner RLS. All substantive saves use the consent RPC.
revoke insert, update on public.products from public, anon, authenticated;
grant update (available_today) on public.products to authenticated;

create function public.save_product_with_consent(p_id uuid, p_product jsonb, p_consent_version text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_business uuid; d public.products; result uuid;
begin
  perform public.require_content_consent(p_consent_version);
  select id into v_business from public.businesses where owner_id = auth.uid();
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  d := jsonb_populate_record(null::public.products, p_product);

  if p_id is null then
    insert into public.products (
      business_id, name, price_paise, description, details, category_id, available_today, is_active,
      delivery_available, pickup_available, delivery_time
    ) values (
      v_business, d.name, d.price_paise, d.description, d.details, d.category_id, d.available_today,
      d.is_active, d.delivery_available, d.pickup_available, d.delivery_time
    ) returning id into result;
  else
    update public.products set
      name = d.name, price_paise = d.price_paise, description = d.description, details = d.details,
      category_id = d.category_id, available_today = d.available_today, is_active = d.is_active,
      delivery_available = d.delivery_available, pickup_available = d.pickup_available,
      delivery_time = d.delivery_time
      where id = p_id and business_id = v_business returning id into result;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  end if;

  insert into public.content_consents (user_id, version, target_type, target_id)
    values (auth.uid(), p_consent_version, 'product', result);
  return result;
end $$;

create function public.can_attach_consented_product_photo(p_product uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.content_consents c join public.content_consent_versions v on v.version = c.version
    where c.user_id = auth.uid() and c.target_type = 'product' and c.target_id = p_product and v.active
  )
$$;
revoke all on function public.submit_business_for_review(text), public.save_product_with_consent(uuid,jsonb,text),
  public.can_attach_consented_product_photo(uuid) from public, anon;
grant execute on function public.submit_business_for_review(text), public.save_product_with_consent(uuid,jsonb,text),
  public.can_attach_consented_product_photo(uuid) to authenticated;

drop policy product_images_write on public.product_images;
create policy product_images_insert_with_consent on public.product_images for insert to authenticated
  with check (public.owns_product(product_id) and public.can_attach_consented_product_photo(product_id));
create policy product_images_update_with_consent on public.product_images for update to authenticated
  using (public.owns_product(product_id))
  with check (public.owns_product(product_id) and public.can_attach_consented_product_photo(product_id));
create policy product_images_delete_own on public.product_images for delete to authenticated
  using (public.owns_product(product_id));
