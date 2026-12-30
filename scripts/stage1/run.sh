set -euo pipefail
cd "$GITHUB_WORKSPACE"
image=postgis/postgis:17-3.5@sha256:01a6a70e41e6c4467c8f55f6063555ed72db2d6662cd0d571040d42eadaeb6f6
docker pull "$image" >/dev/null
docker image inspect --format '{{index .RepoDigests 0}}' "$image"
docker run -d --name lab --network none -e POSTGRES_HOST_AUTH_METHOD=trust "$image" -c wal_level=logical >/dev/null
trap 'docker rm -f lab >/dev/null' EXIT
for i in {1..70}; do if docker exec lab pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi; sleep 1; done
sql(){ docker exec -i -e PGOPTIONS='-c search_path=public,extensions -c plpgsql.check_asserts=on' lab psql -X -q -v ON_ERROR_STOP=1 -U postgres -d "$1"; }
sql postgres <<'SQL'
create role anon;
create role authenticated;
create role authenticator;
create role service_role bypassrls;
create role supabase_admin;
create database baseline template template0;
create database restored template template0;
create database recovery template template0;

create database interrupted template template0;
SQL
applyfile(){ echo "$1 $(basename "$2")"; sql "$1" < "$2"; }
M=supabase/migrations
test "$(ls "$M"/*.sql | wc -l)" = 25
for db in baseline; do
 applyfile "$db" scripts/stage1/boot.sql
 for m in "$M"/*.sql; do
  case "$db:$(basename "$m")" in
    baseline:20261209*|baseline:20261227*) continue;;
  esac
  applyfile "$db" "$m"
 done
 echo "PASS $db replay"
done
applyfile baseline scripts/stage1/seed.sql
applyfile baseline scripts/stage1/verify.sql
manifest(){
 sql "$1" <<'SQL'
select split_part(record,':',1),count(*),md5(string_agg(record,',' order by record)) from (
select 'role:'||rolname||':'||rolconfig::text as record from pg_roles where rolname='authenticator'
union all select 'policy:'||row_to_json(p)::text from pg_policies p where schemaname in ('public','storage')
union all select 'fn:'||pg_get_functiondef(oid)||coalesce((select string_agg(a::text,',' order by a::text) from unnest(proacl) a),'') from pg_proc p where pronamespace='public'::regnamespace and prokind='f'
union all select 'trigger:'||pg_get_triggerdef(oid) from pg_trigger where not tgisinternal
union all select 'grants:'||(to_jsonb(g)-'table_catalog')::text from information_schema.role_table_grants g where table_schema in ('public','storage','auth')
union all select 'auth:'||row_to_json(u)::text from auth.users u
union all select 'identity:'||row_to_json(i)::text from auth.identities i
union all select 'object:'||row_to_json(o)::text from storage.objects o
union all select 'bucket:'||row_to_json(b)::text from storage.buckets b
union all select 'job:'||row_to_json(j)::text from cron.job j
union all select 'business:'||row_to_json(b)::text from businesses b
union all select 'enquiry:'||row_to_json(e)::text from enquiries e
union all select 'complaint:'||row_to_json(c)::text from complaints c
union all select 'consent:'||row_to_json(c)::text from content_consent_versions c
) details group by 1 order by 1;
SQL
}
manifest baseline > "$RUNNER_TEMP/before"
sql baseline <<'SQL'
begin;
do $$declare code text;begin
perform set_config('request.jwt.claim.sub',(select owner_id::text from businesses where slug='other-shop'),true);
begin perform submit_business_for_review('2026-12-07-v1');exception when others then code:=sqlstate;end;
assert code is not distinct from '22P02';
end$$;
rollback;
SQL
echo 'PASS reproduced legacy 22P02 without retained writes'
applyfile baseline scripts/stage1/privacy.sql
echo 'PASS baseline and pre-upgrade privacy'
docker exec lab pg_dump -U postgres -Fc baseline > "$RUNNER_TEMP/lab.dump"
mkdir -p "$RUNNER_TEMP/seed"/{avatars,business-media} "$RUNNER_TEMP/restored"
cd "$RUNNER_TEMP/seed"
printf 'fixture-avatar' > avatars/a.webp
printf 'fixture-media' > business-media/b.webp
sha256sum avatars/a.webp business-media/b.webp > ../checks
tar -cf ../objects.tar avatars business-media
cd ../restored
tar -xf ../objects.tar
sha256sum -c ../checks
cd "$GITHUB_WORKSPACE"
restoredb(){ docker exec -i lab pg_restore -U postgres -d "$1" --exit-on-error < "$RUNNER_TEMP/lab.dump"; applyfile "$1" scripts/stage1/verify.sql; }
restoredb interrupted
applyfile interrupted "$M"/20261227163230*.sql
sql interrupted <<'SQL'
do $$begin
assert to_regprocedure('public.notify_application_review()') is not null and to_regclass('tibu_alerts.runs') is null;
end$$;
SQL
echo 'PASS interrupted state recognized after first migration, hold traffic'
restoredb restored
manifest restored > "$RUNNER_TEMP/after"
diff -u "$RUNNER_TEMP/before" "$RUNNER_TEMP/after"
echo 'PASS restored synthetic manifest comparison'
for m in supabase/migrations/20261227163230_application_notifications.sql supabase/migrations/20261227163235_nearby_digest.sql supabase/migrations/20261227180144_fix_application_checklist.sql; do applyfile restored "$m"; done
applyfile restored scripts/stage1/privacy.sql
echo 'PASS selective upgrade privacy and retained history'
applyfile restored scripts/stage1/checks.sql
echo 'PASS consent, application, demotion, digest suppression and access'
restoredb recovery
manifest recovery > "$RUNNER_TEMP/recovered"
cmp "$RUNNER_TEMP/before" "$RUNNER_TEMP/recovered"
applyfile recovery scripts/stage1/privacy.sql
echo 'PASS second recovery into a clean baseline'

sql restored <<'SQL'
update profiles set role='admin' where full_name='Synthetic3';
update businesses set status='rejected' where slug='other-shop';
SQL
race(){
 sql restored <<SQL
begin;
select set_config('request.jwt.claim.sub',(select id::text from profiles where full_name='Synthetic$1'),true);
select set_config('fixture.shop',(select id::text from businesses where slug='other-shop'),true);
set local role authenticated;
do \$\$begin
 $2
 perform pg_sleep(0.25);
exception when others then
 if sqlerrm not like '$3:%' then raise; end if;
end\$\$;
commit;
SQL
}
twice(){
 race "$@" & first=$!
 race "$@" & second=$!
 wait "$first"
 wait "$second"
}
twice 4 "perform submit_business_for_review('2026-12-07-v1');" invalid_status
sql restored <<'SQL'
do $$begin
assert (select count(*)=1 from notifications where payload ? 'applicationEvent');
assert (select status='pending' from businesses where slug='other-shop');
end$$;
SQL
twice 3 "perform admin_set_business_status(current_setting('fixture.shop')::uuid,'approved');" invalid_transition
sql restored <<'SQL'
do $$begin
assert (select status='approved' from businesses where slug='other-shop');
end$$;
SQL
echo 'PASS competing submissions and approvals'

# Bind synthetic identities only inside the lab's disconnected network namespace.
sql restored <<'SQL'
delete from products where name='Test object';
update businesses set status='rejected' where slug='other-shop';
alter role authenticator login;
grant authenticated to authenticator;
create or replace function auth.uid() returns uuid language sql stable as $$
 select (current_setting('request.headers')::json->>'x-fixture')::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
 select current_setting('request.jwt.claims')::json->>'role'
$$;
SQL
docker run -d --name lab-api --network container:lab \
 -e PGRST_DB_URI=postgres://authenticator@127.0.0.1:5432/restored \
 -e PGRST_DB_ANON_ROLE=authenticated \
 postgrest/postgrest:v12.2.3 >/dev/null
trap 'docker rm -f lab-api lab >/dev/null' EXIT
docker run --rm --network container:lab -v "$GITHUB_WORKSPACE:/work" -w /work \
 -e TIBU_SYNTHETIC=1 node:22-bookworm \
 node node_modules/vitest/vitest.mjs run scripts/stage1/journeys.test.js --reporter verbose \
 || { docker logs lab-api --tail 15; exit 1; }
