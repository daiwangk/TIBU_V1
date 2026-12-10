-- Existing estimates behave as before until the seller configures a schedule.
alter table public.business_preparation
  add column days_off smallint not null default 0 check (days_off between 0 and 126),
  add column cutoff_ist time check (cutoff_ist < time '24:00');

create table public.enquiry_quote_versions (
  request_id uuid not null references public.enquiry_quote_requests(id) on delete cascade,
  version integer not null check (version > 0),
  total_paise integer not null check (total_paise > 0),
  ready_on date not null,
  ready_at time not null check (ready_at < time '24:00'),
  expires_at timestamptz not null,
  declined_at timestamptz,
  primary key (request_id, version),
  check (expires_at <= ((ready_on + ready_at) at time zone 'Asia/Kolkata'))
);

insert into public.enquiry_quote_versions(request_id, version, total_paise, ready_on, ready_at, expires_at)
select id, 1, quote_total_paise, quote_ready_on, quote_ready_at,
  (quote_ready_on + quote_ready_at) at time zone 'Asia/Kolkata'
from public.enquiry_quote_requests where quote_total_paise is not null;

alter table public.enquiry_quote_versions enable row level security;
revoke all on public.enquiry_quote_versions from public, anon, authenticated;
grant select on public.enquiry_quote_versions to authenticated;
-- The parent request's RLS permits only participants in a live enquiry.
create policy enquiry_quote_versions_participant_read on public.enquiry_quote_versions for select to authenticated
  using (exists (select 1 from public.enquiry_quote_requests r where r.id = request_id));

create function public.act_on_enquiry_quote(
  p_request uuid, p_action text, p_expected_version integer,
  p_total_paise integer default null, p_ready_on date default null,
  p_ready_at time default null, p_expires_at timestamptz default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_thread uuid;
  v_now timestamptz;
  v_latest public.enquiry_quote_versions;
  v_version integer;
  v_accepted_at timestamptz;
  v_message text;
begin
  if v_actor is null then raise exception 'login_required' using errcode = '28000'; end if;
  if p_action is null or p_action not in ('offer', 'accept', 'decline')
    or p_expected_version is null or p_expected_version < 0 then
    raise exception 'invalid_quote_action' using errcode = '22023';
  end if;

  -- Use the same sender/enquiry lock order as existing writes to the conversation.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('tibu.enquiry_messages:' || v_actor::text, 0)
  );
  select e.id into v_thread
    from public.enquiry_quote_requests r join public.enquiries e on e.id = r.enquiry_id
    join public.businesses b on b.id = e.business_id
    where r.id = p_request and e.customer_id is not null and b.status = 'approved'
      and ((p_action = 'offer' and public.owns_business(e.business_id))
        or (p_action <> 'offer' and e.customer_id = v_actor))
    for update of e;
  if not found then raise exception 'quote_action_forbidden' using errcode = '42501'; end if;

  select accepted_at into strict v_accepted_at from public.enquiry_quote_requests where id = p_request for update;
  select * into v_latest from public.enquiry_quote_versions
    where request_id = p_request order by version desc limit 1;
  v_version := coalesce(v_latest.version, 0);
  v_now := clock_timestamp();

  -- Replaying an already committed send is harmless. A stale action cannot change the latest terms.
  if p_action = 'offer' and v_version - 1 = p_expected_version and
    (v_latest.total_paise, v_latest.ready_on, v_latest.ready_at, v_latest.expires_at)
      = (p_total_paise, p_ready_on, p_ready_at, p_expires_at) then
    return;
  end if;
  if p_expected_version <> v_version then raise exception 'quote_version_changed' using errcode = '22023'; end if;
  if p_action = 'accept' and v_accepted_at is not null then return; end if;
  if p_action = 'decline' and v_latest.declined_at is not null then return; end if;
  if v_accepted_at is not null then raise exception 'quote_already_accepted' using errcode = '22023'; end if;

  if p_action = 'offer' then
    if num_nonnulls(p_total_paise, p_ready_on, p_ready_at, p_expires_at) <> 4
      or p_total_paise <= 0 or p_ready_at = time '24:00'
      or p_expires_at <= v_now or p_expires_at > ((p_ready_on + p_ready_at) at time zone 'Asia/Kolkata')
      or p_ready_on > (v_now at time zone 'Asia/Kolkata')::date + 365 then
      raise exception 'invalid_seller_quote' using errcode = '22023';
    end if;
    insert into public.enquiry_quote_versions(request_id, version, total_paise, ready_on, ready_at, expires_at)
    values (p_request, v_version + 1, p_total_paise, p_ready_on, p_ready_at, p_expires_at);
    update public.enquiry_quote_requests set quote_total_paise = p_total_paise,
      quote_ready_on = p_ready_on, quote_ready_at = p_ready_at where id = p_request;
    v_message := case when v_version = 0 then 'The seller sent a quote.' else 'The seller sent a revised quote.' end;
  else
    if v_version = 0 or v_latest.declined_at is not null or v_latest.expires_at <= v_now then
      raise exception 'quote_no_longer_open' using errcode = '22023';
    end if;
    if p_action = 'accept' then
      update public.enquiry_quote_requests set accepted_at = v_now where id = p_request;
      v_message := 'The buyer accepted a quote.';
    else
      update public.enquiry_quote_versions set declined_at = v_now where request_id = p_request and version = v_version;
      v_message := 'The buyer declined a quote.';
    end if;
  end if;

  insert into public.enquiry_messages(enquiry_id, sender_id, body) values (v_thread, v_actor, v_message);
end $$;

revoke all on function public.act_on_enquiry_quote(uuid, text, integer, integer, date, time, timestamptz)
  from public, anon, authenticated;
grant execute on function public.act_on_enquiry_quote(uuid, text, integer, integer, date, time, timestamptz) to authenticated;

-- Existing open preview tabs can act on the first offer only.
create or replace function public.respond_to_enquiry_quote(
  p_request uuid, p_total_paise integer default null, p_ready_on date default null, p_ready_at time default null
) returns void language sql security invoker set search_path = '' as $$
  select public.act_on_enquiry_quote(
    p_request,
    case when num_nonnulls(p_total_paise, p_ready_on, p_ready_at) = 0 then 'accept' else 'offer' end,
    case when num_nonnulls(p_total_paise, p_ready_on, p_ready_at) = 0 then 1 else 0 end,
    p_total_paise, p_ready_on, p_ready_at, (p_ready_on + p_ready_at) at time zone 'Asia/Kolkata'
  );
$$;

-- Bit 0 is Monday, bit 6 is Sunday. Cutoff is inclusive and preparation
-- counts open days after the first day the seller can take the request.
create function public.preparation_meets_deadline(
  p_local_now timestamp, p_deadline date, p_lead_days smallint, p_days_off smallint, p_cutoff time
) returns boolean language sql immutable set search_path = '' as $$
  with first_day as (
    select p_local_now::date + case when p_local_now::time >= p_cutoff then 1 else 0 end as d
  ),
  start_day as (
    select d + n as d from first_day cross join generate_series(0, 6) s(n)
    where (p_days_off & (1 << (extract(isodow from (d + n))::int - 1))) = 0
    order by n limit 1
  )
  select coalesce((
    select p_deadline >= d
      and (p_days_off & (1 << (extract(isodow from p_deadline)::int - 1))) = 0
      and ((p_deadline - d) / 7) * (7 - bit_count(p_days_off::int::bit(7))) + (
        select count(*) from generate_series(1, (p_deadline - d) % 7) s(n)
        where (p_days_off & (1 << (extract(isodow from (d + n))::int - 1))) = 0
      ) >= p_lead_days
    from start_day
  ), false);
$$;

revoke all on function public.preparation_meets_deadline(timestamp, date, smallint, smallint, time)
  from public, anon, authenticated;
grant execute on function public.preparation_meets_deadline(timestamp, date, smallint, smallint, time)
  to anon, authenticated;

create or replace function public.search_ready_products(
  p_ready_by date,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_km double precision default 15,
  p_category text default null,
  p_query text default null,
  p_min_price_paise int default null,
  p_max_price_paise int default null,
  p_available_today boolean default false,
  p_sort text default 'distance',       -- 'distance' | 'newest' | 'price_asc' | 'price_desc'
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid, name text, price_paise int, image_url text, available_today boolean,
  business_id uuid, business_slug text, business_name text, business_logo_url text,
  locality text, rating_avg numeric, category_slug text,
  created_at timestamptz, distance_m double precision
)
language sql stable set search_path = public, extensions as $$
  with o as (
    select case when p_lat is not null and p_lng is not null
                then st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography end as g
  )
  select p.id, p.name, p.price_paise,
         (select pi.url from public.product_images pi where pi.product_id = p.id order by pi.sort_order, pi.created_at limit 1),
         p.available_today,
         b.id, b.slug, b.name, b.logo_url, b.locality, b.rating_avg, c.slug,
         p.created_at,
         case when o.g is not null then st_distance(b.location, o.g) end
  from public.products p
  join public.businesses b on b.id = p.business_id
  join public.categories c on c.id = coalesce(p.category_id, b.category_id)
  join public.business_preparation prep on prep.business_id = b.id
  cross join o
  where p.is_active and b.status = 'approved'
    and p_ready_by between (statement_timestamp() at time zone 'Asia/Kolkata')::date
                       and (statement_timestamp() at time zone 'Asia/Kolkata')::date + 365
    and public.preparation_meets_deadline(statement_timestamp() at time zone 'Asia/Kolkata',
      p_ready_by, prep.lead_days, prep.days_off, prep.cutoff_ist)
    and (p_ready_by > (statement_timestamp() at time zone 'Asia/Kolkata')::date or p.available_today)
    and c.id in (select public.category_ids(p_category))
    and (o.g is null or p_radius_km is null or st_dwithin(b.location, o.g, p_radius_km * 1000))
    and (p_query is null or btrim(p_query) = ''
         or p.name ilike '%' || btrim(p_query) || '%'
         or p.description ilike '%' || btrim(p_query) || '%'
         or b.name ilike '%' || btrim(p_query) || '%')
    and (p_min_price_paise is null or p.price_paise >= p_min_price_paise)
    and (p_max_price_paise is null or p.price_paise <= p_max_price_paise)
    and (not p_available_today or p.available_today)
  order by
    case when p_sort = 'distance' and o.g is not null then st_distance(b.location, o.g) end asc nulls last,
    case when p_sort = 'price_asc'  then p.price_paise end asc,
    case when p_sort = 'price_desc' then p.price_paise end desc,
    p.created_at desc,
    p.id
  limit least(p_limit, 50) offset p_offset;
$$;
