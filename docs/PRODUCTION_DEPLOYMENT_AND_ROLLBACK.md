# Coordinated deployment and recovery · 28 Dec 2026

Planning only. No operational authority. Use the [audit](FINAL_PRE_INTEGRATION_AUDIT.md) and [sign-off sheet](LAUNCH_READINESS.md). Production operations belong to an authorized release operator. Preserve all existing flags until explicitly approved.

## One application release

1. Record main cf2c4745 and the four immutable heads in the audit. Freeze changes to the stack. Recheck ancestry, required reviews and Actions before integration. Keep #113, #118, #120, email and other held work out.
2. Review in dependency order #123 → #124 → #125 → #126. **Do not merge #123 to main first.** Main can auto-publish. The #126 tree already contains all four. After separate authorization create a release branch from its verified head, with preview builds excluded. Open one aggregate PR to main, preserving the original PRs for traceability. Confirm the app tree matches #126 except separately approved launch corrections, including required client content. If policy requires individual merges, assemble them only on a protected non-deploying integration branch in the same order and verify the resulting tree.
3. Keep main stationary. On any drift compare the new tree and repeat tests. Require npm run check, npm run check:size, seller/buyer, performance, hosted dev, device and policy review on the release candidate. Verify clean install and non-shipping fixtures. Record approvals, artifact identity and route metrics. This documentation PR is separate from product approval.
4. Before the release window, obtain explicit authority for backup, maintenance, database changes, functions, flags, merge, one Pages publication, smoke testing and recovery. Verify branch controls and suspend automatic production builds under that authority. If publication cannot be held reliably, stop. Never use successive main merges as a release mechanism.
5. Under maintenance isolate seller writes and moderation, including existing tabs and API clients. Schedule outside digest and cleanup windows. Record in-flight work. Deploy compatible database and required functions first, then verify the previous UI and candidate against the new schema. Keep public traffic held if either has incompatible writes or links.
6. Only after all gates pass, merge the aggregate PR once under approval. Verify the merge tree and main CI. Publish only that reviewed main revision once using the approved Pages release mechanism. Verify production deployment ID, commit, asset hashes and target before restoring traffic. Do not assume a preview or a skipped build was published. Re-enable normal build controls only after confirming no queued intermediate build.
7. After verification close or reconcile the original drafts with links to the integrated SHA. Do not replay them. Monitor through the next 10:30 IST batch and the following day. Record release and rollback owners, timestamps, evidence and disposition.

## Migration ledger

**29 December correction.** This table covers development only. F6 contains 25 files across both histories. Preserve both December 13 protections, exclude all three December 9 files and follow the [selective matrix and recovery gates](MIGRATION_RECONCILIATION.md).

Read-only dev ledger, 23 versions. Each corresponding filename was found in the combined tree. Only the final three were compared in full against stored SQL and all matched exactly. No production baseline inferred.

| Order | Repository migration | Scope |
|---:|---|---|
| 1 | [20260925000001_init_schema.sql](../supabase/migrations/20260925000001_init_schema.sql) | Baseline |
| 2 | [20260925000002_functions_triggers.sql](../supabase/migrations/20260925000002_functions_triggers.sql) | Baseline |
| 3 | [20260925000003_rls_policies.sql](../supabase/migrations/20260925000003_rls_policies.sql) | Baseline |
| 4 | [20260925000004_rpc.sql](../supabase/migrations/20260925000004_rpc.sql) | Baseline |
| 5 | [20260925000005_storage.sql](../supabase/migrations/20260925000005_storage.sql) | Baseline |
| 6 | [20260925000006_seed_categories.sql](../supabase/migrations/20260925000006_seed_categories.sql) | Baseline |
| 7 | [20260927000007_fix_connected_order.sql](../supabase/migrations/20260927000007_fix_connected_order.sql) | Baseline |
| 8 | [20261002000008_rev2_delivery_fields.sql](../supabase/migrations/20261002000008_rev2_delivery_fields.sql) | Baseline |
| 9 | [20261002000009_push_subscriptions.sql](../supabase/migrations/20261002000009_push_subscriptions.sql) | Baseline |
| 10 | [20261006000010_search_stable_order.sql](../supabase/migrations/20261006000010_search_stable_order.sql) | Baseline |
| 11 | [20261108000011_enquiry_integrity.sql](../supabase/migrations/20261108000011_enquiry_integrity.sql) | Baseline |
| 12 | [20261108000012_h4_enquiry_contact_integrity.sql](../supabase/migrations/20261108000012_h4_enquiry_contact_integrity.sql) | Baseline |
| 13 | [20261207123452_grievances_consent.sql](../supabase/migrations/20261207123452_grievances_consent.sql) | Consent / deletion prerequisite review |
| 14 | [20261207123453_approve_seller_consent_v1.sql](../supabase/migrations/20261207123453_approve_seller_consent_v1.sql) | Consent / deletion prerequisite review |
| 15 | [20261207170743_account_deletion.sql](../supabase/migrations/20261207170743_account_deletion.sql) | Consent / deletion prerequisite review |
| 16 | [20261207182545_account_deletion_guards.sql](../supabase/migrations/20261207182545_account_deletion_guards.sql) | Consent / deletion prerequisite review |
| 17 | [20261207185053_account_deletion_private_jobs.sql](../supabase/migrations/20261207185053_account_deletion_private_jobs.sql) | Consent / deletion prerequisite review |
| 18 | [20261209000001_quotes_and_ready_by.sql](../supabase/migrations/20261209000001_quotes_and_ready_by.sql) | Separate quote / schedule scope |
| 19 | [20261209000002_quote_lifecycle_and_seller_schedule.sql](../supabase/migrations/20261209000002_quote_lifecycle_and_seller_schedule.sql) | Separate quote / schedule scope |
| 20 | [20261209000003_seller_closure_dates.sql](../supabase/migrations/20261209000003_seller_closure_dates.sql) | Separate quote / schedule scope |
| 21 | [20261227163230_application_notifications.sql](../supabase/migrations/20261227163230_application_notifications.sql) | #124 |
| 22 | [20261227163235_nearby_digest.sql](../supabase/migrations/20261227163235_nearby_digest.sql) | #124 |
| 23 | [20261227180144_fix_application_checklist.sql](../supabase/migrations/20261227180144_fix_application_checklist.sql) | #125 |

- Require a fresh production history report from the operator and compare definitions, grants, hooks, triggers, active cron command and extension availability. Stop on missing, extra, altered or partially applied versions until explained. Never edit deployed migrations, synthesize ledger rows or blindly push all outstanding SQL.
- For versions 13–17 follow [the existing production runbook](build/15_PRODUCTION_ROLLOUT.md). Confirm consent v1, seller write compatibility, REST pre-request hook, Storage guards and discovery publication. Drain deletion jobs before the private queue lock. Rehearse with the same CLI path on a restored isolated baseline without an outer transaction. Verify submit-complaint and delete-account origins, secrets, server kill switch and UI gates separately. Do not enable new browser flags as part of this audit.
- Versions 18–20 belong to a separate rollout. If absent, inspect dependencies and rehearse the exact selected path on the actual baseline. Do not advance past a gap until the migration owner approves a supported ordering or separate prerequisite release. Keep marketplace quotes off. Schema presence alone does not authorize feature activation.
- #123 adds no SQL. #124 first installs 20261227163230 for transaction-bound application alerts, recipient uniqueness, current-role restriction and demotion cleanup. Validate existing notification rows, active admins and the consent row lock. Older UI may not understand the new review links.
- Next 20261227163235 installs private queue, preference history, daily marker, digest job replacement and protected shop lookup. Verify PostGIS, saved areas, notification payload, most recent successful cron time and unprocessed interval. The replacement reuses the existing schedule. If run history is absent its seed covers only 24 hours. Stop and reconcile older approvals first. Verify exactly one active daily 05:00 UTC schedule with radius 5. No manual catch-up without review.
- Then 20261227180144 restores typed missing-field errors without changing wrapper permissions. Verify incomplete draft and rejected states stay unchanged, no spurious alerts, correction link opens the saved step, concurrent resubmission produces one event. Never release the earlier 22P02 state. #126 adds no SQL.
- Confirm only intended versions applied, compare schema and grants, then run approved isolated buyer, seller and admin tests. Verify old cached clients, new links and data retention. Record pass/fail before unpausing.

## Cutover and rollback checklist

- [ ] Before changes record current healthy Pages production ID, commit, flags, redacted environment names, function revisions, cron and queue counts. Confirm a restorable database backup, separate Storage inventory and recovery copy, and a successful isolated restore. Agree outage window, communications, recovery deadline and decision owner. No paid recovery service without consent.
- [ ] Confirm production target srsffetceelvlciscfat and canonical thetibu.in, authorized auth callbacks and exact allowed origins. Reject fixtures, dev URLs, demo media, private review controls, source maps and credentials. Check www redirect and both thetibu.in and tibu-app.pages.dev where supported.
- [ ] Verify guest Home, Search, category, /category/food, populated product and shop, auth return, private route denial, notifications, report and account controls. Use separately approved disposable identities for writes. Do not contact customers. Inspect console, failed requests, permission errors, stale assets and queue counts immediately, at 15 and 60 minutes and after scheduled processing.
- [ ] Stop immediately for data exposure, wrong backend, startup failure, lost drafts, failed login/contact, blocked seller writes, misdirected alerts, duplicates or material performance regression. Hold traffic and affected writes, pause affected jobs under authorization, preserve evidence without personal data. If deletion is affected stop new server requests first. Keep consent enforcement compatible.
- [ ] Before publication failure, keep the prior build and verify it against the actual schema. After publication restore the recorded compatible production deployment through Pages. If older clients cannot process new links or satisfy consent, keep maintenance in place and use a reviewed forward fix. Recheck both domains, role isolation and retained work. Reconcile main before resuming auto-builds so the faulty version cannot republish.
- [ ] A Pages rollback changes no database state. Preserve notification rows, queued approvals, daily markers, submissions, consent and deletion history. Never reset markers to force delivery. Reconcile in-flight operations exactly once. Database repair requires a separately reviewed forward migration. Restore backups only in isolation unless disaster recovery is explicitly authorized. A database restore cannot reconstruct deleted Storage objects.
- [ ] Record timestamps, owner, recovered commit, data reconciliation and follow-up checks. Resume only with release owner sign-off.

Operator references include [Pages branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) and [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).
