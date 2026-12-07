# Grievance, complaints and content consent rollout

## tibu-dev

1. Confirm the project is `tibu-dev` with ref `lxsnktdqjwgiymlakwem`. Confirm the migration history includes the existing repo migrations. Review the dry-run output for `20261207000013_grievances_consent.sql`.
2. Deploy `submit-complaint` explicitly to that ref before the migration enables the UI. The function must accept unauthenticated reports and verifies any user token it receives through Supabase Auth. Verify the platform-supplied client IP at the function boundary. The function uses the hosted server key for RPC access and HMAC fingerprints. No key goes into frontend env.
3. Apply the migration using the linked CLI from the reviewed branch. Run `supabase/tests/grievances_consent_test.sql` using the database owner. It rolls back fixtures. Check complaints submitted by a guest and signed-in buyer, member versus outsider access to a thread, admin status and reply notes, and repeat or concurrent submissions.
4. Confirm that existing seller availability controls still write successfully. Confirm new product saves, edits and onboarding submissions require a matching version. Rehearse stale forms and photo replacement on a product created before the migration.
5. Run desktop and mobile browser smoke checks against the dev preview. Track Android Back, iOS Safari, keyboard and real-device verification in Device checks.

The traffic limit is five reports per signed-in user or guest email and twenty per network fingerprint per hour. The rate table stores keyed fingerprints rather than raw IP addresses. Guest complaints record the supplied email and return the complaint ID. Staff can follow up by email. Signed-in reporters can read their own status and reporter-visible reply in My complaints. Admin-only data includes guest email, internal notes and the audit trail.

## Production rollout after explicit authorization

1. Obtain release approval and client approval for the exact consent wording and version. Confirm that Cloudflare is serving the release-compatible frontend and confirm the intended production project independently.
2. **Back up first.** Record and verify a restorable pre-rollout database backup. Confirm the backup includes the current schema and retained complaint and consent records if they already exist. Store any exported backups in approved private storage.
3. Compare the deployed production schema and migration history with dev. Dry-run the migration from the reviewed commit. Deploy the Edge Function to the verified production project, then apply the approved migration and approved consent version in the release window. Use an additive follow-up migration to activate a new version and keep previous acceptance records.
4. Verify browser flows, failure and retry, roles, rate limits, and seller writes. Keep the build warning visible until client approval is reflected in the configuration.
5. If the rollout fails, pause traffic to the new endpoints and fix forward or restore the approved backup under the release procedure. Preserve complaint records and audit history when recovering.

The existing seller API remains usable before the project has this migration. Apply the migration only after the updated frontend is live because earlier clients send no consent version.
