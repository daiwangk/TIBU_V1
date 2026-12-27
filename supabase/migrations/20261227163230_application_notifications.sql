-- The public consent RPC locks the seller's business FOR UPDATE before validation.
-- A new event exists only when the status actually changes to pending.
create unique index notifications_application_recipient
  on public.notifications (user_id, (payload->>'applicationEvent'))
  where payload ? 'applicationEvent';

create function public.notify_application_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare event_id uuid := gen_random_uuid();
begin
  insert into public.notifications(user_id,type,title,body,link,payload)
  select a.id, 'system',
    case when old.status = 'rejected' then 'Seller application resubmitted' else 'New seller application' end,
    'Open the application to review the shop.', '/admin/applications/' || new.id,
    jsonb_build_object('applicationEvent', event_id, 'resubmitted', old.status = 'rejected')
  from (select id from public.profiles where role = 'admin' order by id for share) a;
  return new;
end $$;
revoke all on function public.notify_application_review() from public, anon, authenticated;
create trigger notify_application_review after update of status on public.businesses
  for each row when (old.status in ('draft','rejected') and new.status = 'pending')
  execute function public.notify_application_review();

-- Restrictive in addition to owner RLS. A stale JWT never grants admin access.
create policy notifications_application_role on public.notifications as restrictive
  for all to authenticated using (not (payload ? 'applicationEvent') or (select public.is_admin()))
  with check (not (payload ? 'applicationEvent') or (select public.is_admin()));

create function public.clear_revoked_application_alerts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications where user_id = old.id and payload ? 'applicationEvent';
  return new;
end $$;
revoke all on function public.clear_revoked_application_alerts() from public, anon, authenticated;
create trigger clear_revoked_application_alerts after update of role on public.profiles
  for each row when (old.role = 'admin' and new.role <> 'admin')
  execute function public.clear_revoked_application_alerts();
