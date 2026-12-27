-- Preserve the consent wrapper's row lock and the existing missing-key contract.
create or replace function public.submit_business_for_review_unchecked()
returns public.business_status language plpgsql security definer set search_path = '' as $$
declare b public.businesses; missing text[] := '{}';
begin
  select * into b from public.businesses where owner_id = auth.uid();
  if not found then raise exception 'no_business'; end if;
  if b.status not in ('draft', 'rejected') then raise exception 'invalid_status:%', b.status; end if;

  if b.category_id is null            then missing := array_append(missing, 'category'); end if;
  if b.description is null            then missing := array_append(missing, 'description'); end if;
  if b.logo_url is null               then missing := array_append(missing, 'logo'); end if;
  if b.location is null               then missing := array_append(missing, 'location'); end if;
  if b.instagram_handle is null       then missing := array_append(missing, 'instagram_handle'); end if;
  if not exists (select 1 from public.business_contacts where business_id = b.id) then missing := array_append(missing, 'contacts'); end if;
  if not exists (select 1 from public.products where business_id = b.id and is_active) then missing := array_append(missing, 'at_least_one_product'); end if;
  if array_length(missing, 1) > 0 then
    raise exception 'incomplete_application:%', array_to_string(missing, ',');
  end if;

  update public.businesses set status = 'pending', submitted_at = now(), rejection_reason = null where id = b.id;
  return 'pending';
end $$;
revoke all on function public.submit_business_for_review_unchecked() from public, anon, authenticated;
