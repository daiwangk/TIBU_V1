# Grievance, complaints and content consent rollout

Online grievance controls require `VITE_FEATURES_GRIEVANCE=true` and active
configuration from the selected backend. An unset flag disables the controls
in ordinary and main-branch builds. The local example opts in for dev.
Set the Cloudflare Pages **Preview** build variable `VITE_FEATURES_GRIEVANCE=true`
only for verified tibu-dev previews. An unset value stays off regardless of
the branch or URL. Production keeps its existing seller submissions and the
Grievance Officer's email until rollout.

## tibu-dev

1. Confirm the project is `tibu-dev` with ref `lxsnktdqjwgiymlakwem`. The deployed version and repository filename both use `20261207123452_grievances_consent`. Compare the linked migration list with the repo before applying anything else.
2. Deploy `submit-complaint` explicitly to that ref before applying the migration. The function accepts guest reports and verifies any supplied user token through Supabase Auth. It accepts browser requests from Tibu Pages and its previews. Use a local origin only with dev. Confirm the intended browser origin before a custom domain rollout.
3. Apply the migration using the linked CLI from the reviewed branch. Run `supabase/tests/grievances_consent_test.sql` using the database owner. It rolls back fixtures. Check complaints submitted by a guest and signed-in buyer, member versus outsider access to a thread, admin status and reply notes, and repeat or concurrent submissions.
4. Confirm that existing seller availability controls still write successfully. Confirm new product saves, edits and onboarding submissions require a matching version. Rehearse stale forms and photo replacement on a product created before the migration.
5. Run desktop and mobile browser smoke checks against the dev preview. Track Android Back, iOS Safari, keyboard and real-device verification in Device checks. Add `test-dev-complaints` to a same-repo PR to run the deployed HTTP checks. Use the run's cleanup marker to delete only synthetic guest reports and their matching history and rate rows from dev, in one transaction. Verify the marker matches zero rows afterward.

The traffic limit is five reports per signed-in user or guest email and twenty per network fingerprint per hour. The rate table stores keyed fingerprints rather than raw IP addresses. Guest complaints record the supplied email and return the complaint ID. Staff can follow up by email. Signed-in reporters can read their own status and reporter-visible reply in My complaints. Admin-only data includes guest email, internal notes and the audit trail.

## Production

Use the [production rollout](15_PRODUCTION_ROLLOUT.md) for the reviewed release order and recovery steps.

## Database rollback

1. Confirm the project and take a restorable backup before removing the feature. Pause the complaint endpoint and coordinate the frontend rollback so seller writes can use the restored API.
2. Export and preserve any complaint, audit and acceptance records. The [down script](../../supabase/rollback/20261207123452_grievances_consent.sql) takes a lock and refuses to run while complaint or acceptance rows exist. Arrange an approved retention or archival procedure for a database with records before proceeding.
3. Start a transaction as the database owner and run the down script. Verify that the original `submit_business_for_review()` RPC, product grants and `product_images_write` policy are restored. Confirm the new complaint and consent objects are absent. Run `ROLLBACK` for a rehearsal or `COMMIT` for an approved rollout reversal.
4. After a committed reversal, reconcile migration history with the repository's release plan before running another automatic migration. Verify the seller save, availability and onboarding paths from the rollback frontend.
