select cron.unschedule('tibu-f5j-simulation');
drop trigger mail_moderated on public.businesses;
CREATE OR REPLACE FUNCTION public.notify_application_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare event_id uuid := gen_random_uuid();
begin
  insert into public.notifications(user_id,type,title,body,link,payload)
  select a.id, 'system',
    case when old.status = 'rejected' then 'Seller application resubmitted' else 'New seller application' end,
    'Open the application to review the shop.', '/admin/applications/' || new.id,
    jsonb_build_object('applicationEvent', event_id, 'resubmitted', old.status = 'rejected')
  from (select id from public.profiles where role = 'admin' order by id for share) a;
  return new;
end $function$;
drop schema tibu_mail cascade;