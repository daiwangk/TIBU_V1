-- Approved-shop schedules remain publicly readable. The existing owner policy controls writes.
alter table public.business_preparation
  add column closed_dates date[] not null default '{}'::date[],
  add constraint business_preparation_closed_dates_check check (
    cardinality(closed_dates) <= 30
    and case when array_ndims(closed_dates) > 1 then false
      else array_position(closed_dates, null) is null end
  );

-- Count an exception only when it replaces an open day. A closure on the first
-- working day consumes that day too, shifting preparation to the next open day.
create function public.preparation_meets_deadline(
  p_local_now timestamp, p_deadline date, p_lead_days smallint, p_days_off smallint,
  p_cutoff time, p_closed_dates date[]
) returns boolean language sql immutable set search_path = '' as $$
  select not (p_deadline = any(p_closed_dates)) and public.preparation_meets_deadline(
    p_local_now,
    p_deadline,
    (p_lead_days + (
      select count(distinct closure)
      from unnest(p_closed_dates) as dates(closure)
      where closure between p_local_now::date + case when p_local_now::time >= p_cutoff then 1 else 0 end and p_deadline
        and (p_days_off & (1 << (extract(isodow from closure)::int - 1))) = 0
    ))::smallint,
    p_days_off,
    p_cutoff
  );
$$;

revoke all on function public.preparation_meets_deadline(timestamp, date, smallint, smallint, time, date[])
  from public, anon, authenticated;
grant execute on function public.preparation_meets_deadline(timestamp, date, smallint, smallint, time, date[])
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
      p_ready_by, prep.lead_days, prep.days_off, prep.cutoff_ist, prep.closed_dates)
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
