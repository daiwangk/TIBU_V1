-- Run in an explicit transaction. Verify the pre-feature state before committing.
-- Back up and export complaint records before rollback. The guard prevents data loss.
lock table public.complaints, public.complaint_history, public.complaint_submission_limits,
  public.content_consents, public.content_consent_versions in access exclusive mode;
do $guard$
begin
  if exists (select from public.complaints) or exists (select from public.content_consents) then
    raise exception 'Rollback requires empty complaint and consent tables. Preserve records before proceeding.';
  end if;
end
$guard$;

drop policy product_images_insert_with_consent on public.product_images;
drop policy product_images_update_with_consent on public.product_images;
drop policy product_images_delete_own on public.product_images;
create policy product_images_write on public.product_images for all to authenticated
  using (public.owns_product(product_id)) with check (public.owns_product(product_id));

drop function public.submit_business_for_review(text);
alter function public.submit_business_for_review_unchecked() rename to submit_business_for_review;
grant execute on function public.submit_business_for_review() to authenticated;
revoke update (available_today) on public.products from authenticated;
grant insert, update on public.products to anon, authenticated;

drop function public.can_attach_consented_product_photo(uuid);
drop function public.save_product_with_consent(uuid,jsonb,text);
drop function public.require_content_consent(text);
drop function public.grievance_config();
drop function public.review_complaint(uuid,text,text,text,bigint);
drop function public.my_complaints(integer);
drop function public.submit_complaint(uuid,text,text,uuid,text,text,text,text,uuid);
drop table public.content_consents, public.content_consent_versions;
drop table public.complaint_submission_limits, public.complaint_history, public.complaints;
