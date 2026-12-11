-- Activate the approved Section 5 wording and retain previous consent records.
do $$
begin
  lock table public.content_consent_versions in share row exclusive mode;

  update public.content_consent_versions
    set active = false
    where version = '2026-12-07-draft-1'
      and active
      and draft
      and wording = 'I confirm that I own this content or have the necessary rights and permissions to provide it and allow Tibu to display it as part of the relevant listing. I am responsible for its accuracy and lawfulness.';

  if not found then
    raise exception 'Expected active seller consent draft was not found';
  end if;

  insert into public.content_consent_versions (version, wording, draft, active)
    values (
      '2026-12-07-v1',
      'I confirm that I own this content or have the necessary rights and permissions to provide it and allow Tibu to display it as part of the relevant listing or platform feature. I am responsible for its accuracy and lawfulness.',
      false,
      true
    );
end $$;
