do $$begin
assert (select count(*)=7 from auth.users) and (select count(*)=7 from auth.identities);
assert (select count(*)=2 from storage.objects) and (select count(*)=2 from storage.buckets);
assert (select count(*)=3 from cron.job);
assert (select count(*)=29 and bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r');
assert (select count(*)=53 from pg_policies where schemaname in ('public','storage'));
assert exists(select from pg_publication_tables where pubname='supabase_realtime' and tablename='discovery_revision');
assert not has_function_privilege('authenticated','public.begin_account_deletion(uuid)','execute');
assert to_regclass('public.enquiry_quote_requests') is null and to_regclass('public.business_preparation') is null;
assert to_regclass('tibu_alerts.runs') is null;
end$$;

