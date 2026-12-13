begin;

-- Keep the administrative record readable while removing copied reporter data.
create function public.redact_complaint_note(note text, identifiers text[])
returns text language plpgsql immutable set search_path = '' as $$
declare token text; pattern text;
begin
  if note is null then return null; end if;
  for token in select value from (select distinct btrim(t) as value from unnest(identifiers) t) v
                where value <> '' order by length(value) desc, value loop
    -- Escape regex punctuation in literal names and avoid matches inside words.
    select string_agg(case when strpos($chars$\.^$|()[]{}*+?$chars$, ch)>0
                           then chr(92)||ch else ch end, '' order by pos)
      into pattern from string_to_table(token, null) with ordinality as letters(ch,pos);
    note := regexp_replace(note, '(?<![[:alnum:]])'||pattern||'(?![[:alnum:]])',
                           case when length(token)<3 then '*' else '[x]' end, 'gi');
  end loop;
  note := regexp_replace(note, '[[:alnum:]._%+\-]+@[[:alnum:].\-]+\.[[:alpha:]]{2,}', '[x]', 'gi');
  return regexp_replace(note, '\+?[0-9]([ ().-]*[0-9]){7,14}', '[x]', 'g');
end $$;
revoke all on function public.redact_complaint_note(text,text[]) from public, anon, authenticated, service_role;

create function public.clear_reporter_complaints()
returns trigger language plpgsql security definer set search_path = '' as $$
declare complaint record; reporter_email text; tokens text[];
begin
  select email into reporter_email from auth.users where id=old.id;
  for complaint in select id, details, guest_email from public.complaints
                    where reporter_id=old.id order by id for update loop
    tokens := array[complaint.details, reporter_email, complaint.guest_email, old.full_name, old.phone];
    update public.complaints set reporter_id=null, guest_email=null, details='[removed]',
           admin_note=public.redact_complaint_note(admin_note,tokens),
           reply=public.redact_complaint_note(reply,tokens)
     where id=complaint.id;
    update public.complaint_history set admin_note=public.redact_complaint_note(admin_note,tokens),
           reply=public.redact_complaint_note(reply,tokens) where complaint_id=complaint.id;
    -- Advance the revision so an admin with a stale form cannot put scrubbed text back.
    insert into public.complaint_history(complaint_id,status,admin_note,reply)
      select id,status,admin_note,reply from public.complaints where id=complaint.id;
  end loop;
  return old;
end $$;
revoke all on function public.clear_reporter_complaints() from public, anon, authenticated, service_role;
create trigger clear_reporter_complaints before delete on public.profiles
for each row execute function public.clear_reporter_complaints();
-- Scrub contact text when a retained review loses its author reference.
-- After detachment the author can no longer be identified for a later scrub.
create function public.scrub_deleted_review_contact()
returns trigger language plpgsql security definer set search_path = '' as $$
declare tokens text[];
begin
    select array[u.email,p.full_name,p.phone] into tokens
      from auth.users u join public.profiles p on p.id=u.id where u.id=old.user_id;
    new.body := public.redact_complaint_note(new.body,tokens);
    update public.notifications set body=public.redact_complaint_note(body,tokens)
     where type='review_new' and payload->>'review_id'=old.id::text;
  return new;
end $$;
revoke all on function public.scrub_deleted_review_contact() from public, anon, authenticated, service_role;
create trigger scrub_deleted_review_contact before update of user_id on public.reviews
for each row when (old.user_id is not null and new.user_id is null)
execute function public.scrub_deleted_review_contact();
commit;
