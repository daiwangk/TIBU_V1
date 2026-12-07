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

The deployed last-admin request, an already-open hosted browser tab, and full managed-log sink verification remain release gates. Cleanup confirmed zero fixture users, objects, Vault entries, fault triggers and pending jobs.

## Production

Use the [production rollout](15_PRODUCTION_ROLLOUT.md) for the reviewed release order and recovery steps.
