# Production rollout for grievance and account deletion

Run this only with explicit production release approval. The target is `tibu-prod` (`srsffetceelvlciscfat`), never the dev project `lxsnktdqjwgiymlakwem`. Record the approved release SHA, consent wording and version, release owner, rollback owner, and smoke window. Use an isolated checkout of that SHA. Keep passwords, connection strings, Storage and service credentials outside git and CI logs. Keep grievance and account deletion off until step 4. Keep marketplace quotes off in Production until its separate release.

## Cloudflare Preview variables

In Cloudflare Pages → Settings → Variables and Secrets → Preview, set the following values for previews that are configured to build against verified `tibu-dev`. Redeploy the preview after changing build variables.

| Variable | Value |
|---|---|
| `VITE_DATA_SOURCE` | `supabase` |
| `VITE_SUPABASE_URL` | `https://lxsnktdqjwgiymlakwem.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The dev project's public publishable key |
| `VITE_FEATURES_GRIEVANCE` | `true` after confirming the grievance migration and `submit-complaint` deployment |
| `VITE_FEATURES_MARKETPLACE_QUOTES` | `false` by default. Use `true` only in Preview with the verified quotes and seller schedule migrations on `tibu-dev`. |
| `VITE_FEATURES_ACCOUNT_DELETION` | `false` by default. Set `true` only for an intended deletion test with the deletion migrations and `delete-account` already deployed. |

For previews targeting any other project, leave all three flags unset or set them to `false`. If previews share variables that cannot be scoped to the verified dev target, leave all three flags off in the shared configuration. The app requires an explicit `true` for each flag, regardless of branch name or backend URL. In Cloudflare Production, leave all three flags off until step 4. The production build guard rejects marketplace quotes and permits an explicit grievance or account deletion opt-in only with the production Supabase target.

## 1. Back up first

Configure a PostgreSQL service called `tibu-prod-maintenance` using the production direct or session pooler address and SSL. Supply its password through a protected password file or the release secret store. Use a `pg_dump` version at least as recent as the server. Confirm the connection resolves to the verified project in the dashboard before running any command. If the managed project has a pre-existing PostgREST pre-request hook, record its value and stop until the release includes a reviewed integration.

```bash
set -euo pipefail
umask 077
PROD_REF=srsffetceelvlciscfat
DB='service=tibu-prod-maintenance'
BACKUP_DIR="$APPROVED_PRIVATE_BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP="$BACKUP_DIR/tibu-prod-$STAMP.dump"
pg_dump --dbname="$DB" --format=custom --file="$BACKUP"
pg_restore --list "$BACKUP" > "$BACKUP.manifest"
sha256sum "$BACKUP" > "$BACKUP.sha256"
```

Verify that the manifest includes the public and Auth data and grants, Storage metadata, and Supabase migration history. Back up the actual `avatars` and `business-media` objects separately through the project’s approved Storage export. Record an object inventory and check counts and sample checksums. The database backup covers metadata only. Rehearse the approved migrations and SQL checks on the backup restored to a disposable PostgreSQL container without network access. Require the rollback owner to confirm the backup before continuing.

## 2. Apply reviewed migrations in order

Schedule a maintenance window for seller writes. The grievance migration changes the write path for onboarding and listings before the enabled browser assets are available. Coordinate older tabs and resume seller writes only after step 4 passes.

Use a scoped checkout for each push. Include the applied migration files and only the next approved migration. Keep the quote and scheduling migrations out of the checkout.

Before applying any migration to production, restore the verified baseline into an isolated database and rehearse the exact checked-in file through the same pinned Supabase CLI version and `db push` command path and options used for production. Change only the target to the isolated database. Never wrap the migration in an outer transaction in the rehearsal harness. Check every pending file for statements that require a transaction or cannot run inside one. If a file requires a transaction, put the transaction boundaries in the reviewed file so the rehearsal and production execute identical SQL. Stop for unexpected migrations, ledger drift, or a failed rehearsal.

1. `20261207123452_grievances_consent.sql`
2. `20261207123453_approve_seller_consent_v1.sql` (consent version only)
3. `20261207170743_account_deletion.sql`
4. `20261207182545_account_deletion_guards.sql`
5. `20261207185053_account_deletion_private_jobs.sql`

For each migration, print the project ref and verify it is `srsffetceelvlciscfat`. In the scoped checkout, run `supabase db push --remote="$PROD_REF" --skip-vault --dry-run` and confirm the single expected version. Apply with `supabase db push --remote="$PROD_REF" --skip-vault` and record the new ledger with `supabase migration list --remote="$PROD_REF"`. Finish any pending deletion jobs before changing the queue schema.

Record the applied versions and verify the grievance config, deletion grants, REST pre-request hook, Storage policies, and discovery revision publication. Keep the flags off until both functions are ready.

## 3. Deploy the functions

```bash
supabase functions deploy submit-complaint --project-ref "$PROD_REF" --no-verify-jwt
supabase functions deploy delete-account --project-ref "$PROD_REF" --no-verify-jwt
```

After deploying, verify the downloaded source for each Edge Function and its shared runtime files against the same full merged commit used to deploy. The check prints SHA-256 for each file after normalizing line endings and exits nonzero on a missing, unexpected, or different file. On failure, stop before activation and reconcile the deployment with the approved commit. Run the existing origin and complaint-length checks after the source check passes.

```bash
node scripts/verify-edge-source.mjs "$PROD_REF" "$MERGED_SHA"
```

The functions verify user sessions in their handlers. Verify that server credentials exist only in the Supabase function environment.

- Production: set `CORS_ALLOWED_ORIGIN=https://tibu-app.pages.dev` and leave `CORS_ALLOWED_ORIGIN_PATTERN` unset. Check that the exact origin is accepted and that preview and unknown origins are refused.
- Dev: use the same exact origin and set `CORS_ALLOWED_ORIGIN_PATTERN` to the expression below. The functions anchor the expression to the full origin. Both handlers reject requests carrying an Origin header when the exact origin setting is missing or blank, even if the optional pattern is set.

```text
https://[a-z0-9-]+\.tibu-app\.pages\.dev|http://(?:localhost|127\.0\.0\.1)(?::\d{1,5})?
```

Account deletion requires `ACCOUNT_DELETION_ENABLED=true` in each environment. Keep it off on production until step 4. Record basic HTTP status and code only when checking both endpoints.

## 4. Enable the features

Enable only after the migration and deployed function checks pass. Allow the server-side deletion function with `supabase secrets set ACCOUNT_DELETION_ENABLED=true --project-ref "$PROD_REF"`. In Cloudflare Pages → Settings → Variables and Secrets → Production, set `VITE_FEATURES_GRIEVANCE=true` and `VITE_FEATURES_ACCOUNT_DELETION=true`. Build and deploy the approved release SHA. Verify the deployed assets query `srsffetceelvlciscfat` and pass the production bundle guard. Require a fresh client reload before testing seller writes.

## 5. Smoke-test with disposable production accounts

- With an approved synthetic listing and accounts, verify guest report, signed-in report, admin resolution, consent onboarding, and product add and edit. Check that a non-admin cannot view private complaint data.
- Seed a disposable buyer with saved and recent items, notifications, an avatar, a review, and a chat. Seed a disposable seller with a listing, product, media, a received review, and an enquiry. Delete each through Profile → Account settings. Verify Auth, Storage, personal rows, retained anonymised reviews and chat, closed replies, and disappearance from fresh Home and Search and an already-open tab.
- Keep production administrators intact during the smoke. Exercise the last-admin branch on the isolated restoration or staging environment, then verify a disposable admin can self-delete while real administrators remain present.
- Verify rejected old credentials without exporting tokens. Scan the deletion window for emails, passwords, complete tokens or keys, and any handler-written logs. Supabase gateway caller UUIDs are expected and remain until provider log rotation. Leave the managed logs intact and record only aggregate results.
- Clear only the disposable smoke data. Record the release SHA, migration versions, Edge deployment versions, and each outcome. Reopen seller writes when these checks pass.

## 6. Roll back

1. Disable new deletion attempts first. Set `ACCOUNT_DELETION_ENABLED=false` on the verified project and set `VITE_FEATURES_ACCOUNT_DELETION=false` on Cloudflare Production, then redeploy. Review in-flight deletion jobs and reconcile finished operations. Keep the hardened REST and Storage protections while reviewing recovery.
2. If grievance is affected, pause seller writes and stop accepting complaints before disabling its UI. Keep the compatible consent frontend available while consent enforcement is active. Disable `VITE_FEATURES_GRIEVANCE` and redeploy only after restoring a compatible seller write path. If you use the checked-in grievance rollback script, take a fresh backup, preserve required complaint and consent records, and rehearse in a transaction on an isolated restore. The script refuses to remove tables containing retained records.
3. If account deletion has run, retain the nullable history foreign keys, audit rows and any pending retry jobs. Use a reviewed forward fix. If the REST hook itself must be removed, restore the previous setting and reload PostgREST after approval. Verify old-token protection through the replacement before reopening deletion.
4. Use the database and Storage backups to recover collateral damage in isolation. A database rollback cannot restore Storage bytes or selectively undo completed deletions. Obtain approval before restoring any individual account or object. Reconcile migration history and repeat the seller write, browse, access and session smoke checks before reopening traffic.

### Additional post-activation smoke checks

- Upload unique synthetic objects to both Storage buckets. After deleting their owner, verify the object keys are absent from the Storage API and a cache-bypassed download fails for each key.
- Exercise an expired access token without refresh credentials. Verify protected reads and writes fail and the UI offers sign-in.
- Open one disposable account in two tabs. Delete it in the first tab, then navigate and attempt a protected action in the second. Verify access is denied and private cached content clears.
