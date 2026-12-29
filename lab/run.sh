set -euo pipefail
cd "$GITHUB_WORKSPACE"
image=postgis/postgis:17-3.5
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
create database development template template0;
SQL
applyfile(){ echo "$1 $(basename "$2")"; sql "$1" < "$2"; }
M=supabase/migrations
test "$(ls "$M"/*.sql | wc -l)" = 25
for db in baseline development; do
 applyfile "$db" lab/boot.sql
 for m in "$M"/*.sql; do
  case "$db:$(basename "$m")" in
    baseline:20261209*|baseline:20261227*|development:20261213*) continue;;
  esac
  applyfile "$db" "$m"
 done
 echo "PASS $db replay"
done
applyfile baseline lab/seed.sql
applyfile baseline lab/verify.sql
applyfile baseline lab/privacy.sql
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
restoredb(){ docker exec -i lab pg_restore -U postgres -d "$1" --exit-on-error < "$RUNNER_TEMP/lab.dump"; applyfile "$1" lab/verify.sql; }
restoredb restored
for m in "$M"/20261227*.sql; do applyfile restored "$m"; done
applyfile restored lab/privacy.sql
echo 'PASS selective upgrade privacy and retained history'
applyfile restored lab/checks.sql
echo 'PASS consent, application, demotion, digest suppression and access'
restoredb recovery
applyfile recovery lab/privacy.sql
echo 'PASS second recovery into a clean baseline'
