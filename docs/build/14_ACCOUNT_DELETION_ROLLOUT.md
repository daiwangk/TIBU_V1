# Account deletion rollout

## Dev verification

- Dev project ref is `lxsnktdqjwgiymlakwem`. Migration `20261207170743_account_deletion.sql` and Edge Function `delete-account` are installed there.
- Run `supabase/tests/account_deletion_test.sql` as a database owner on dev. Its fixture changes roll back. Run `npm run check` and `npm run check:size` for the Edge handler, frontend and credential checks.
- Browser and hosted Auth and Storage smoke checks must use disposable accounts. Delete a buyer and a seller from **Profile → Account settings**. Verify incorrect password and interrupted deletion can be retried, followed by Home as a guest on success. Reload and check the session remains cleared. Verify a surviving buyer can read the old chat but can't send a reply. Confirm the seller's direct URLs and discovery entries disappear.
- Pending device coverage includes physical Android, iPhone and Safari.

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

Scanned dev `event_message` plus structured `log_attributes` from 22:30 IST on 7 December through the retest and cleanup. The log query returned counts only. No matched values were copied to the PR. Scans matched email form, JWT/secret form, password-assignment form and UUID form. UUID form identifies a shape that also occurs in request and execution IDs. The two structured user-ID fields queried were empty.

| Source | Lines | Email form | Token form | Password-like | UUID form |
|---|---:|---:|---:|---:|---:|
| Function console | 26 | 0 | 0 | 0 | 26 |
| Function gateway | 25 | 0 | 0 | 0 | 25 |
| Postgres | 334 | 11 | 9 | 3 | 21 |

The retest window from 00:48 IST on 8 December contained zero email, token or password-form matches across the three sources. Earlier token matches were in Postgres fixture SQL and log metadata. The newer hosted harness generated credentials on dev, kept Authorization values out of SQL literals and returned only status and existence checks. Fixture responses, Vault secrets and users were removed. Continue to keep passwords and bearer tokens out of SQL text and out of diagnostics. The earlier hosted log matches remain visible under managed retention, so the all-runs gate remains open.

### Build targets and flags

| Build | Supabase target | Grievance / deletion | Where configured and evidence |
|---|---|---|---|
| Production Pages | `tibu-prod` (`srsffetceelvlciscfat`) is the documented production target | Off / off by default, keep both off until rollout | Pages **Production** build variables. Current dashboard values were not re-read. |
| Cloudflare branch previews | `tibu-dev` (`lxsnktdqjwgiymlakwem`) is the configured target documented for previews | Auto grievance opt-in requires the dev Supabase URL and Supabase data source / deletion requires explicit opt-in and capability | Pages **Preview** build variables plus `vite.config.js`. Cloudflare Access blocked inspection of the deployed bundle. |
| Separate `main` preview | Backend unverified | Neither flag auto-enables for `main` | Requires readback of the deployment settings or the served bundle. |
| Local dev | Default mock without Supabase. The isolated live-test build was configured for tibu-dev | Both default off. The isolated test config explicitly opted in to deletion | `.env.example` and ignored `.env.local`. No shared environment settings changed. |

Dev has both Edge Functions active and all four feature migrations. Leave this PR unmerged while any gate remains open. The production runbook remains unexecuted.

## Production

Use the [production rollout](15_PRODUCTION_ROLLOUT.md) for the reviewed release order and recovery steps.
