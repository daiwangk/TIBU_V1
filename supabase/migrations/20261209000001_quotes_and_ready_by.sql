-- Preparation estimates are public for approved shops. Quote details are private to a live thread.
create table public.business_preparation (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  lead_days smallint not null check (lead_days between 0 and 90)
);

alter table public.business_preparation enable row level security;
revoke all on public.business_preparation from public, anon, authenticated;
grant select on public.business_preparation to anon, authenticated;
grant insert, update, delete on public.business_preparation to authenticated;
create policy preparation_public_read on public.business_preparation for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved'));
create policy preparation_owner_manage on public.business_preparation for all to authenticated
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create table public.enquiry_quote_requests (
  id uuid primary key,
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  needed_by date not null,
  quantity integer not null check (quantity between 1 and 999),
  fulfilment text not null check (fulfilment in ('pickup', 'delivery')),
  created_at timestamptz not null default now(),
  quote_total_paise integer check (quote_total_paise > 0),
  quote_ready_on date,
  quote_ready_at time,
  accepted_at timestamptz,
  check (num_nonnulls(quote_total_paise, quote_ready_on, quote_ready_at) in (0, 3)),
  check (accepted_at is null or quote_total_paise is not null)
);

create index enquiry_quotes_thread_idx on public.enquiry_quote_requests(enquiry_id, created_at, id);
create index enquiry_quotes_product_idx on public.enquiry_quote_requests(product_id);
alter table public.enquiry_quote_requests enable row level security;
revoke all on public.enquiry_quote_requests from public, anon, authenticated;
grant select on public.enquiry_quote_requests to authenticated;
create policy enquiry_quotes_participant_read on public.enquiry_quote_requests for select to authenticated
  using (exists (
    select 1 from public.enquiries e where e.id = enquiry_id
      and e.customer_id is not null and e.business_id is not null
      and (e.customer_id = auth.uid() or public.owns_business(e.business_id))
  ));

create function public.request_enquiry_quote(
  p_request uuid, p_business uuid, p_product uuid, p_needed_by date,
  p_quantity integer, p_fulfilment text, p_notes text default ''
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_product_name text;
  v_thread uuid;
begin
  if v_actor is null then raise exception 'login_required' using errcode = '28000'; end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('tibu.enquiry_messages:' || v_actor::text, 0)
  );

  select e.id into v_thread
    from public.enquiry_quote_requests r join public.enquiries e on e.id = r.enquiry_id
    where r.id = p_request and e.customer_id = v_actor and e.business_id = p_business
      and r.product_id = p_product and r.needed_by = p_needed_by
      and r.quantity = p_quantity and r.fulfilment = p_fulfilment;
  if found then return v_thread; end if;

  if p_request is null or p_needed_by is null or p_needed_by not between v_today and v_today + 365
    or p_quantity is null or p_quantity not between 1 and 999
    or p_fulfilment is null or p_fulfilment not in ('pickup', 'delivery')
    or length(coalesce(p_notes, '')) > 1400 then
    raise exception 'invalid_quote_request' using errcode = '22023';
  end if;

  select p.name into v_product_name from public.products p join public.businesses b on b.id = p.business_id
    where p.id = p_product and p.business_id = p_business and p.is_active and b.status = 'approved'
      and ((p_fulfilment = 'pickup' and coalesce(p.pickup_available, b.pickup_available))
        or (p_fulfilment = 'delivery' and coalesce(p.delivery_available, b.delivery_available)))
    for share of p;
  if not found then raise exception 'quote_item_unavailable' using errcode = 'P0002'; end if;

  v_thread := public.send_enquiry(p_business,
    'Quote requested for ' || p_quantity || ' item(s) by ' || p_needed_by || ' (' || p_fulfilment || ').'
      || case when btrim(coalesce(p_notes, '')) <> '' then E'\n\n' || btrim(p_notes) else '' end,
    p_product);
  insert into public.enquiry_quote_requests(id, enquiry_id, product_id, product_name, needed_by, quantity, fulfilment)
    values (p_request, v_thread, p_product, v_product_name, p_needed_by, p_quantity, p_fulfilment);
  return v_thread;
end $$;

create function public.respond_to_enquiry_quote(
  p_request uuid, p_total_paise integer default null, p_ready_on date default null, p_ready_at time default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_now timestamp := now() at time zone 'Asia/Kolkata';
  v_quote public.enquiry_quote_requests;
  v_thread uuid;
  v_accept boolean := num_nonnulls(p_total_paise, p_ready_on, p_ready_at) = 0;
  v_message text;
begin
  if v_actor is null then raise exception 'login_required' using errcode = '28000'; end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('tibu.enquiry_messages:' || v_actor::text, 0)
  );

  select e.id into v_thread
    from public.enquiry_quote_requests r join public.enquiries e on e.id = r.enquiry_id
    join public.businesses b on b.id = e.business_id
    where r.id = p_request and e.customer_id is not null and b.status = 'approved'
      and ((v_accept and e.customer_id = v_actor) or (not v_accept and public.owns_business(e.business_id)))
    for update of e;
  if not found then raise exception 'quote_action_forbidden' using errcode = '42501'; end if;
  select * into strict v_quote from public.enquiry_quote_requests where id = p_request for update;

  if v_accept then
    if v_quote.accepted_at is not null then return; end if;
    if v_quote.quote_total_paise is null or v_quote.quote_ready_on + v_quote.quote_ready_at <= v_now then
      raise exception 'quote_not_available_to_accept' using errcode = '22023';
    end if;
    update public.enquiry_quote_requests set accepted_at = now() where id = p_request;
    v_message := 'The buyer accepted a quote.';
  else
    if v_quote.quote_total_paise is not null then
      if (p_total_paise, p_ready_on, p_ready_at) = (v_quote.quote_total_paise, v_quote.quote_ready_on, v_quote.quote_ready_at)
        then return; end if;
      raise exception 'quote_already_sent' using errcode = '22023';
    end if;
    if num_nonnulls(p_total_paise, p_ready_on, p_ready_at) <> 3 or p_total_paise <= 0
      or p_ready_on + p_ready_at <= v_now or p_ready_on > v_now::date + 365
      or p_ready_at = time '24:00' then
      raise exception 'invalid_seller_quote' using errcode = '22023';
    end if;
    update public.enquiry_quote_requests set quote_total_paise = p_total_paise,
      quote_ready_on = p_ready_on, quote_ready_at = p_ready_at where id = p_request;
    v_message := 'The seller sent a quote.';
  end if;

  insert into public.enquiry_messages(enquiry_id, sender_id, body) values (v_thread, v_actor, v_message);
end $$;

create function public.delete_archived_enquiry_quotes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.enquiry_quote_requests where enquiry_id = new.id;
  return new;
end $$;

create trigger delete_archived_enquiry_quotes after update of customer_id, business_id on public.enquiries
  for each row when (new.customer_id is null or new.business_id is null)
  execute function public.delete_archived_enquiry_quotes();

revoke all on function public.delete_archived_enquiry_quotes() from public, anon, authenticated;
revoke all on function public.request_enquiry_quote(uuid, uuid, uuid, date, integer, text, text) from public, anon, authenticated;
revoke all on function public.respond_to_enquiry_quote(uuid, integer, date, time) from public, anon, authenticated;
grant execute on function public.request_enquiry_quote(uuid, uuid, uuid, date, integer, text, text) to authenticated;
grant execute on function public.respond_to_enquiry_quote(uuid, integer, date, time) to authenticated;

-- Filter before sorting and paging, preserving the normal search filters and order.

create function public.search_ready_products(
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
    and p_ready_by between (now() at time zone 'Asia/Kolkata')::date
                       and (now() at time zone 'Asia/Kolkata')::date + 365
    and (now() at time zone 'Asia/Kolkata')::date + prep.lead_days::int <= p_ready_by
    and (p_ready_by > (now() at time zone 'Asia/Kolkata')::date or p.available_today)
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

revoke all on function public.search_ready_products(date, double precision, double precision, double precision, text, text, integer, integer, boolean, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_ready_products(date, double precision, double precision, double precision, text, text, integer, integer, boolean, text, integer, integer)
  to anon, authenticated;
