# Controlled release review · 29 December 2026

**NO-GO for production.** The F6 candidate at 1b4e490d passes selective SQL replay on a synthetic baseline. A fresh, recoverable release point and provider checks remain open. This review supersedes earlier inventory and scheduling estimates.

## Migration compatibility

The hosted ledgers have 17 common versions, two exclusive to production and six exclusive to development. Main at cf2c4745 contains 22 files. F6 contains 25. A directory push would include held features. Use only the three numbered files below. Keep every historical file and ledger row intact.

| SQL source | Production | Dev | Evidence or action |
|---|---|---|---|
| [20260925000001_init_schema](../supabase/migrations/20260925000001_init_schema.sql) | yes | yes | Matching statements |
| [20260925000002_functions_triggers](../supabase/migrations/20260925000002_functions_triggers.sql) | yes | yes | Matching statements |
| [20260925000003_rls_policies](../supabase/migrations/20260925000003_rls_policies.sql) | yes | yes | Matching statements |
| [20260925000004_rpc](../supabase/migrations/20260925000004_rpc.sql) | yes | yes | Matching statements |
| [20260925000005_storage](../supabase/migrations/20260925000005_storage.sql) | yes | yes | Matching statements |
| [20260925000006_seed_categories](../supabase/migrations/20260925000006_seed_categories.sql) | yes | yes | Matching statements |
| [20260927000007_fix_connected_order](../supabase/migrations/20260927000007_fix_connected_order.sql) | yes | yes | Matching statements |
| [20261002000008_rev2_delivery_fields](../supabase/migrations/20261002000008_rev2_delivery_fields.sql) | yes | yes | Matching statements |
| [20261002000009_push_subscriptions](../supabase/migrations/20261002000009_push_subscriptions.sql) | yes | yes | Matching statements |
| [20261006000010_search_stable_order](../supabase/migrations/20261006000010_search_stable_order.sql) | yes | yes | Matching statements |
| [20261108000011_enquiry_integrity](../supabase/migrations/20261108000011_enquiry_integrity.sql) | yes | yes | EOL only, 5 / 5 |
| [20261108000012_h4_enquiry_contact_integrity](../supabase/migrations/20261108000012_h4_enquiry_contact_integrity.sql) | yes | yes | EOL only, 4 / 4 |
| [20261207123452_grievances_consent](../supabase/migrations/20261207123452_grievances_consent.sql) | yes | yes | Batch, 48 / 1 |
| [20261207123453_approve_seller_consent_v1](../supabase/migrations/20261207123453_approve_seller_consent_v1.sql) | yes | yes | Matching statements |
| [20261207170743_account_deletion](../supabase/migrations/20261207170743_account_deletion.sql) | yes | yes | Batch, 27 / 1 |
| [20261207182545_account_deletion_guards](../supabase/migrations/20261207182545_account_deletion_guards.sql) | yes | yes | Batch, 23 / 1 |
| [20261207185053_account_deletion_private_jobs](../supabase/migrations/20261207185053_account_deletion_private_jobs.sql) | yes | yes | Batch + transaction wrapper, 18 / 1 |
| [20261209000001_quotes_and_ready_by](../supabase/migrations/20261209000001_quotes_and_ready_by.sql) | — | yes | Exclude · quote requests and preparation |
| [20261209000002_quote_lifecycle_and_seller_schedule](../supabase/migrations/20261209000002_quote_lifecycle_and_seller_schedule.sql) | — | yes | Exclude · lifecycle and schedules |
| [20261209000003_seller_closure_dates](../supabase/migrations/20261209000003_seller_closure_dates.sql) | — | yes | Exclude · closure dates |
| [20261213000001_order_independent_account_deletion](../supabase/migrations/20261213000001_order_independent_account_deletion.sql) | yes | — | Keep · deletion and product history |
| [20261213000002_redact_deleted_reporter_complaints](../supabase/migrations/20261213000002_redact_deleted_reporter_complaints.sql) | yes | — | Keep · reporter erasure |
| [20261227163230_application_notifications](../supabase/migrations/20261227163230_application_notifications.sql) | — | yes | Apply 1 · application alerts |
| [20261227163235_nearby_digest](../supabase/migrations/20261227163235_nearby_digest.sql) | — | yes | Apply 2 · daily digest |
| [20261227180144_fix_application_checklist](../supabase/migrations/20261227180144_fix_application_checklist.sql) | — | yes | Apply 3 · checklist |

Statement counts are production / development. Eleven shared fingerprints matched exactly. Two match after line-ending normalization. Three more match after compacting whitespace and statement delimiters. The private-jobs migration also needs outer BEGIN/COMMIT normalization. Batching affects failure boundaries even when executable content agrees. Preserve its lock, pending-job abort and atomicity. Never reapply it. Normalization is supporting evidence only and cannot establish runtime equivalence or rule out out-of-band edits.

### Five differing shared routines

| Routine | Difference and release treatment |
|---|---|
| begin_account_deletion | Retain the December 13 lock and retry path. It detaches business, product, customer and approval references before profile removal and preserves history independently of cascade order. The earlier dev path depends on cascades. Preserve private cleanup jobs and restricted execution. |
| my_enquiries | Production distinguishes a removed product from a general shop enquiry. Keep product_removed handling. |
| tg_enquiry_message_after | Preserve product_unavailable on subsequent messages and replies. The removal trigger also marks earlier linked notifications. |
| job_new_business_digest | Replace the rolling 24-hour discovery link with first-approval queueing, daily IST marker, preference and location eligibility within 5 km and a recipient-bound lookup. Preserve the job name, schedule and signature. Review the seed interval from the last successful job start or 24-hour fallback before cutover. |
| submit_business_for_review_unchecked | Replace scalar concatenation into an array with array_append across seven missing-field checks. Preserve the locking consent wrapper and successful submission semantics. |

Also retain the December 13 complaint helper and its call path. Clear reporter identifiers, guest address and narrative, redact copied details in notes, replies, notifications and previous history and preserve a sanitized revision. Keep review attribution and contact cleanup. Development is unsuitable as a production replacement. None of the three approved files needs the December 9 schema in the synthetic replay.

## Isolated results

[Successful rehearsal](https://github.com/daiwangk/TIBU_V1/actions/runs/52544977857) · [pinned harness](https://github.com/daiwangk/TIBU_V1/tree/99210d1c1cafe9cbc1823b0c6fa31647d4e33f59/lab). PostgreSQL 17/PostGIS ran locally on a disposable GitHub runner with container networking disabled. No laptop database runtime was available. The test branch was returned to the F6 tree. Reproduction requires the pinned commit and a disposable runner with Docker, Bash and GITHUB_WORKSPACE and RUNNER_TEMP set. Run bash lab/run.sh there only.

- Clean 19 and 23 replays passed. Reproduced legacy 22P02 before the upgrade. Restored a custom-format dump into separate databases and detected an incomplete state after file one. Recovered from the original snapshot rather than continuing a partial release.
- Verified seven synthetic users and identities, two shops, two buckets and object records, three inert jobs, 29 public tables with RLS, 53 policies across public and Storage, publication membership and restricted RPCs. Two synthetic files survived archive extraction and SHA-256 checks.
- The first extended test had a quoting error. A subsequent comparison included the destination database name in grant rows. The final test excludes only table_catalog from that comparison. Grant, function and ACL, policy, trigger and selected data manifests matched on both clean restores.
- Only the three approved SQL files ran on the restored baseline. Deletion retries, cleanup candidates, review privacy, complaint redaction, removed-product history and buyer access assertions passed. Valid and incomplete submissions, reapplication, demotion and digest checks passed. The isolated digest returned one then zero, with recipient access and denial to another authenticated subject.
- These are source-based tests. Managed Auth and Storage were modeled, jobs inert and cluster roles shared. Object checks used files outside the database. No real customer data, hosted cron invocation, Edge execution, Pages rollback, full managed restore or live migration ledger write was tested.

## Recovery and release authorization

The private 15 December backup job reports success for the database, two Storage buckets, isolated restore and teardown. Both archived items have digests and expire 14 January 2027 IST. Metadata only. No archive inspection, real restore, current recoverability or recovery time guarantee.

1. Owner approval A covers a new private backup only. Agree acceptable data loss, downtime, retention, access, operator and incident owner. Verify destination and encryption. Before cutover freeze writes and coordinate job boundaries under separate operational permission. Capture one consistent database point and matching object inventory. Include migrations, schema, extensions, data, sequences, grants, RLS, roles, Auth users and identities, bucket policies and every file with path, size and checksum. Record exceptions for managed Auth and roles.
2. Record function versions, source, JWT settings and secret references in the restricted runbook. Inventory Auth callbacks, SMTP settings, job schedules, last successes, pending queues, daily markers and external hooks. Pin the current Pages production build, domains, flags and environment references. Keep secret material in the owner's vault.
3. Approval B separately covers decrypting and restoring that snapshot to restricted infrastructure. Isolate outbound access first. Disable jobs, hooks, delivery and sign-in. Restore prerequisites, database and objects, reconcile counts, ownership, policies and checksums, validate identities and access boundaries without contacting customers. Verify Edge configuration against the manifest. Measure actual recovery time and point, document gaps and destroy the copy with evidence. Stop on any drift or cost.
4. After approvals and independent review, pin main plus #123 → #124 → #125 → #126 as one candidate. Keep #127 documentation separate. Verify all checks, client sign-off, physical devices, Auth and the second natural observation. Require a confirmed deployment hold or a single atomic promotion. Do not expose intermediate branches.
5. Separate change approval C must name the operator, outage and exact SQL checksums. Immediately recheck the 19-version baseline, live functions, grants, consent, pending deletions, notification uniqueness, last digest and schedule. Stop on mismatch or an active job. Rehearse the actual version-recording mechanism first. Use an allowlisted migration runner with transactional version tracking. Apply the three numbered files in order, verify each before advancing and leave the December 9 gap documented. Never fabricate or repair ledger entries to hide it.
6. Require the expected 22-version production ledger (19 plus three), intact December 13 behavior, role restrictions, seed counts, checklist and application events. Under deployment approval D publish one verified F6 build to both hosts. Check routing, login, flags, enquiry history, notifications, errors and the next scheduled run before closing the window.
7. If partial SQL, incorrect access, privacy regression or bad counts occur, halt traffic and jobs under incident authority. Roll back an open transaction or review a forward repair. For UI failure use the pinned successful production deployment only after confirming it can consume the new links. Pages rollback leaves the database, Edge and configuration untouched. For corruption obtain separate restore approval, reconcile post-snapshot changes including erasures, revocations and sent alerts, repeat integrity checks and resume jobs once without duplicate delivery.

## Notifications and remaining gates

The 29 December dev job succeeded at 10:30:00.233–10:30:00.673 IST. One daily marker, one approval consumed and exactly one matching in-app notification for the nearby fixture. Far, disabled, missing location and seller each had zero. The recipient lookup returned one shop and four other subjects returned zero using transaction-local claims. Read state persisted. This hosted check did not independently change SQL role. Seller opt-out and missing location confound owner-only exclusion. No email delivery claim.

The 30 December check remains scheduled for 10:40 IST after the natural 10:30 run. Require another successful run and marker, zero new matching notifications, one cumulative delivery and retained read state. Reconcile fixture ownership and counts. Shared development writes are frozen, so cleanup needs separate clearance. Preserve job history and unrelated data.

### Providers and spending

The available browser required sign-in to both dashboards. Current deployment, rollback target, production branch automation, environment parity, flags, usage, domain verification, sender, SMTP ownership and remaining quotas remain unverified. Treat main as auto-publishing. Verify the production SHA on both hosts, previous successful production build and explicit release hold in [Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/). Confirm deletion and grievance settings and that Quotes stays off. Verify variable presence and intended targets without copying secrets.

Earlier Supabase metadata indicates Resend SMTP on port 465. Require team and sender ownership, verified domain, aligned SPF/DKIM and DMARC, separate credentials and callbacks for development, and capacity reserved for confirmation and recovery before any future transactional traffic. No test sends. [Resend pricing](https://resend.com/pricing) lists three Free custom domains. [Quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits) are 100/day and 3,000/month. Confirm actual team entitlement and unused slots before relying on separate domains. [Pages Free](https://developers.cloudflare.com/pages/platform/limits/) allows 500 builds/month. [Supabase Pro](https://supabase.com/pricing) starts at USD 25/month. Additional authorized spend is zero. Existing invoices and headroom are unknown.

### Mobile evidence and sign-off

[Prior unchanged application run](https://github.com/daiwangk/TIBU_V1/actions/runs/52438825799) and [repeat reference](https://github.com/daiwangk/TIBU_V1/actions/runs/52376904869). Simulated mobile LCP in ms.

| Route | Earlier | Later | Later CLS | Later TBT ms |
|---|---:|---:|---:|---:|
| Home | 3781 | 3782 | 0 | 25 |
| Search | 3942 | 3985 | 0 | 18 |
| Category | 4287 | 4285 | 0 | 35 |
| Storefront | 4109 | 4225 | .002 | 13 |
| Product | 4032 | 4048 | .002 | 0 |

All exceed 2.5 s. Keep browser throttling separate from simulated results. Investigate Category image discovery first (7.21–7.22 s median resource load delay followed by 1.24–1.26 s of loading across the two three-run diagnostics), Home transfer contention (about 5.22–5.24 s for an 18.6 KB hero in diagnostics), then route and font readiness for text paints. Compare matched cold loads, waterfall, main-thread tasks and real phones before any intervention. No visual or loading changes made.

**Critical** — no current proven recovery point or confirmed single-release control. **High** — production runner and ledger rehearsal, Auth isolation and provider identity, second observation and scoped teardown, real-device checks and policy sign-off. **Medium** — mobile loading acceptance and residual exact-value log evidence. **Low** — optional copy and later email enhancements. Use [Laiba’s checklist](LAIBA_CHECKLIST.md) for decisions. Keep Quotes, Ready-by, schedules, closure dates and F5J outside this change.
