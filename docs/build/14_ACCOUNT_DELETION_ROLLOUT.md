# Account deletion rollout

## Dev verification

- Dev project ref is `lxsnktdqjwgiymlakwem`. Migration `20261207170743_account_deletion.sql` and Edge Function `delete-account` are installed there.
- Run `supabase/tests/account_deletion_test.sql` as a database owner on dev. Its fixture changes roll back. Run `npm run check` and `npm run check:size` for the Edge handler, frontend and credential checks.
- Browser and hosted Auth and Storage smoke checks must use disposable accounts. Delete a buyer and a seller from **Profile → Account settings**. Verify incorrect password and interrupted deletion can be retried, followed by Home as a guest on success. Reload and check the session remains cleared. Verify a surviving buyer can read the old chat but can't send a reply. Confirm the seller's direct URLs and discovery entries disappear.
- Pending device coverage includes physical Android, iPhone and Safari.

## Schema and access

The previous foreign keys cascaded through enquiries, messages and reviews. Those references now become null. Public reviews still require a visible business. A surviving conversation participant can read the history through the existing participant policy, and write policies block posts and status changes on archived conversations. Existing Auth access tokens can stay usable until expiry, so storage uploads additionally require a current profile. Only the service role can start deletion or collect paths. The audit stores a generated event ID and completion timestamp.

The first transaction drops the profile and its private records and removes the seller from discovery. The deletion job retains the seller's Storage prefixes. The Edge Function removes objects through Storage, then deletes the Auth user. If an external call fails, retry with the same account and password. The job persists until Auth deletion commits.

## Production, after explicit approval

1. Confirm the intended project is `srsffetceelvlciscfat` and identify the exact release commit. Back up the database including Auth and migration history. Back up the Storage objects separately and verify recovery against a disposable project.
2. Review pending dev checks and ensure the production project has the grievance migration prerequisite. Apply the reviewed account-deletion migration and verify its version, grants and policies.
3. Deploy the reviewed Edge Function server-side. Confirm its origin configuration covers the production site. Verify the endpoint on disposable accounts before enabling the production settings entry. The function requires `ACCOUNT_DELETION_ENABLED=true` outside dev. Keep all service credentials server-side.
4. Deploy the approved frontend. Verify the Account settings entry, guest redirect and seller discovery with disposable production smoke accounts approved for that purpose.
5. For an incident, disable the production Edge Function first and withdraw the settings entry. Review any in-progress jobs. Before processing deletions, a rollback can restore the prior schema. After any account has begun deletion, retain the nullable constraints and job records while repairing forward. A schema rollback cannot restore deleted Auth rows or Storage objects.
