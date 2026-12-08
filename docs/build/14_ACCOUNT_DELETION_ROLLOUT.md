# Account deletion rollout

## Dev verification

- Dev project ref is `lxsnktdqjwgiymlakwem`. Migration `20261207170743_account_deletion.sql` and Edge Function `delete-account` are installed there.
- Run `supabase/tests/account_deletion_test.sql` as a database owner on dev. Its fixture changes roll back. Run `npm run check` and `npm run check:size` for the Edge handler, frontend and credential checks.
- Browser and hosted Auth and Storage smoke checks must use disposable accounts. Delete a buyer and a seller from **Profile → Account settings**. Verify incorrect password and interrupted deletion can be retried, followed by Home as a guest on success. Reload and check the session remains cleared. Verify a surviving buyer can read the old chat but can't send a reply. Confirm the seller's direct URLs and discovery entries disappear.
- Pending device coverage includes physical Android, iPhone and Safari.

## Hosted Chromium regression

The **Hosted account deletion** workflow builds the PR head, opens four tabs in Chromium and uses the deployed dev function to remove a disposable seller. It uploads a redacted Chromium trace and a timestamped assertion report for that head. The test does not attempt to create or delete fixtures in production.

The workflow generates fresh confirmed accounts with `@example.invalid` addresses and random passwords. It approves a new dev listing, seeds one open enquiry and inserts the seller's `Earlier fixture reply`. Setup passes the enquiry UUID as a step output and keeps the passwords in a mode-0600 runner file outside the artifact directory. Cleanup runs after setup even if setup or Chromium fails. It removes the disposable enquiry, listing and accounts using IDs reserved for that run. The hosted job runs only from the same-repository `feat/account-deletion` branch on PR #100.

Add one GitHub Actions repository secret, `TIBU_DEV_SERVICE_ROLE_KEY`. In the Supabase dashboard for `tibu-dev` (`lxsnktdqjwgiymlakwem`), go to **Project Settings → API Keys → Legacy API Keys** and copy the `service_role` key directly into **GitHub → Settings → Secrets and variables → Actions → New repository secret**. The setup and cleanup steps validate its project and role and use it only on the runner. Chromium and the frontend build use the existing `TIBU_DEV_PUBLISHABLE_KEY`. The old `TIBU_DEV_OPEN_TAB_FIXTURE` secret is no longer used.

## Schema and access

The previous foreign keys cascaded through enquiries, messages and reviews. Those references now become null. Public reviews still require a visible business. A surviving conversation participant can read the history through the existing participant policy, and write policies block posts and status changes on archived conversations. Existing Auth access tokens can stay usable until expiry, so storage uploads additionally require a current profile. Only the service role can start deletion or collect paths. The audit stores a generated event ID and completion timestamp.

The first transaction drops the profile and its private records and removes the seller from discovery. The deletion job stores keyed fingerprints of the account and Storage prefixes. The fingerprints are generated using a database key unavailable to clients. The Edge Function removes objects through Storage, then deletes the Auth user. If an external call fails, retry with the same account and password. The job persists until Auth deletion commits.

## Hosted dev evidence

The hosted tests used disposable accounts and reported status and aggregate results. The buyer and seller uploaded three PNG objects through Storage before deletion. The last-admin test adjusted roles inside a rolled-back database transaction.

| Check | Result |
|---|---|
| Buyer | Auth session and user, profile, saves, recent history, connections, notifications, push and avatar removed. The review and conversation were retained as Deleted user. The seller’s reply was rejected. |
| Seller | Auth, profile, listing, product and media removed. Both discovery RPCs omitted the listing and the public revision advanced. The surviving buyer could read the closed conversation. Reviews were retained without the listing or author references. |
| Admin | The hosted database regression blocked the last admin. The deployed function removed a disposable admin and left the other administrator active. |
| Old token | Auth, four REST tables including public categories, an RPC, and authenticated Storage reads and writes rejected the pre-deletion token. |
| Interrupted cleanup | A fault scoped to one disposable Storage object produced 503 and exactly one pending job. Removing the fault and retrying returned 200, removed Auth and Storage and added one audit event. |
| Validation and rate limit | Wrong password returned 403. Missing confirmation and a supplied foreign ID returned 400 without changing either account. The sixth attempt returned 429. |
| Data handling | The application queue holds keyed subject and media fingerprints. The deletion audit holds an ID and timestamp. A dev database audit query found zero entries matching the disposable fixture label. CI scanned the production bundle and lazy chunks. |

The isolated production-mode browser check with the flag unset had no settings entry, deletion network requests or browser errors. The direct settings route returned to Profile.

Earlier fixture cleanup confirmed zero fixture users, objects, Vault entries, fault triggers and pending jobs.

## Final gate evidence — 8 December 2026 (IST)

### Deployed dev administrator guard

All requests went through the deployed `delete-account` function on `lxsnktdqjwgiymlakwem`. Only disposable accounts were deletion targets. A short role lease with a timed restore kept the real dev administrators out of the count during each case. Original roles were restored between cases and at the end.

| Administrators at dispatch | Response | State while the test lease was active |
|---|---|---|
| One | `409 last_admin` | Auth user and profile present, no deletion job, one administrator |
| Two, one requester | `200 deleted` | Requester Auth user and profile absent, no deletion job, one administrator |
| Two, both requests queued in one commit | One `200 deleted` and one `409 last_admin` | One admin and its Auth user remained, no deletion jobs |

Final cleanup found both original dev admins, zero fixture users, zero deletion jobs, zero temporary cron jobs and zero temporary HTTP extensions.

### Open buyer tabs

Seller removal revalidation now includes Home and Search catalog queries, Business details, the conversation inbox and the open thread. Archived conversations keep the earlier messages and omit the composer. If a stale tab tries to send before the update arrives, the business-unavailable response triggers a conversation refetch. Added regression coverage for archive rendering and invalidation on revision and refocus.

Cloudflare Access intercepted the exact branch preview. The local Chromium environment disconnected before the hosted four-tab run. Keep this gate open until a signed-in buyer can verify Home, Search, Business and thread in Chromium over a real dev deletion.

### Managed log scan

Scan the authenticated deletion window from `assertions.json` in Supabase's function runtime, Edge Function gateway, API gateway and Postgres logs. Fail on email addresses, passwords, full access or refresh tokens, full API keys or any output written by the `delete-account` handler. Record log counts, with no matched values in the evidence. Runtime lifecycle events and shortened or redacted gateway key identifiers are provider metadata.

Supabase's managed gateway records the authenticated caller UUID in fields such as `subject` and `auth_user`. The UUID remains in those records until the provider rotates them out under its log retention policy. This is accepted platform behaviour. Count UUIDs separately and leave the managed logs intact.

An authenticated dev deletion at 20:50 IST returned `200 deleted`. The scan found zero emails, passwords, complete tokens or complete keys. The caller UUID appeared in one Edge Function gateway row and five API gateway rows. There was no output from the handler. The Auth and profile rows were absent afterward.

#### Earlier investigation

Scanned dev `event_message` plus structured `log_attributes` from 22:30 IST on 7 December through the retest and cleanup. The log query returned counts only. No matched values were copied to the PR. Scans matched email form, JWT/secret form, password-assignment form and UUID form. UUID form identifies a shape that also occurs in request and execution IDs. The two structured user-ID fields queried were empty.

| Source | Lines | Email form | Token form | Password-like | UUID form |
|---|---:|---:|---:|---:|---:|
| Function console | 26 | 0 | 0 | 0 | 26 |
| Function gateway | 25 | 0 | 0 | 0 | 25 |
| Postgres | 334 | 11 | 9 | 3 | 21 |

The retest window from 00:48 IST on 8 December contained zero email, token or password-form matches across the three sources. Earlier token matches were in Postgres fixture SQL and log metadata. The newer hosted harness generated credentials on dev, kept Authorization values out of SQL literals and returned only status and existence checks. Fixture responses, Vault secrets and users were removed. Continue to keep passwords and bearer tokens out of SQL text and out of diagnostics. The earlier hosted log matches remain visible under managed retention. Assess each new deletion window against the criteria above.

#### Individual historical matches

The timestamps below are IST. The PostgreSQL scan covered migration SQL and its log metadata, plus earlier fixture SQL. A redacted classification query returned timestamps, claim categories and equality checks only.

| Category | Times | Classification |
|---|---|---|
| Email E01–E03 | 22:37:43.760, 22:37:44.015, 22:37:44.023 | One real Gmail address from the first migration's SQL and metadata. It matches one existing dev Auth account. |
| Email E04–E06 | 23:55:45.680, 23:55:45.752, 23:55:45.771 | Repeats of the same real address from the guards migration. |
| Email E07–E09 | 00:20:53.641, 00:20:53.675, 00:20:53.696 | Repeats of the same real address from the private-jobs migration. |
| Email E10 and E11 | 00:28:56.964, 00:47:27.929 | Disposable fixture addresses in the reserved `example.invalid` domain. |
| Tokens T01–T09 | 00:22:26.381, 00:26:00.746, 00:26:00.769, 00:26:39.932, 00:27:13.581, 00:27:19.418, 00:29:29.989, 00:33:12.277, 00:38:25.311 | Real legacy **tibu-dev anon key** in fixture SQL. Each JWT had the dev ref, the `anon` role and an empty subject. |
| Password-form P01–P03 | 00:26:00.746, 00:26:39.932, 00:38:25.311 | The same SQL identifier in statements that retrieved a disposable fixture password from Vault. No database-password context in these statements. |

The nine email repeats are personal data, and the dev anon key is a public project credential. The scan found no service-role token. The app's handler returns fixed status codes in [the response helper](../../supabase/functions/delete-account/index.ts#L85). It reads password and Auth values only along the [verification path](../../supabase/functions/delete-account/index.ts#L102-L153). The [cleanup and catch](../../supabase/functions/delete-account/index.ts#L155-L172) do not log inputs or upstream errors. Supabase's managed telemetry is a separate source.

### Build targets and flags

| Build | Supabase target | Grievance / deletion | Where configured and evidence |
|---|---|---|---|
| Production Pages | `tibu-prod` (`srsffetceelvlciscfat`) is the documented production target | Off / off by default, keep both off until rollout | Pages **Production** build variables. Current dashboard values were not re-read. |
| Cloudflare branch previews | `tibu-dev` (`lxsnktdqjwgiymlakwem`) is the configured target documented for previews | Both flags require explicit opt-in. Deletion additionally requires a positive capability response | Pages **Preview** build variables. Cloudflare Access blocked inspection of the deployed bundle. |
| Separate `main` preview | Backend unverified | Both default to off. Deployed flag values are unverified. | Requires readback of the deployment settings or the served bundle. |
| Local dev | Default mock without Supabase. The isolated live-test build was configured for tibu-dev | Both default off. The isolated test config explicitly opted in to deletion | `.env.example` and ignored `.env.local`. No shared environment settings changed. |

Dev has both Edge Functions active and all four feature migrations. Leave this PR unmerged while any gate remains open. The production runbook remains unexecuted.

## Production

Use the [production rollout](15_PRODUCTION_ROLLOUT.md) for the reviewed release order and recovery steps.
