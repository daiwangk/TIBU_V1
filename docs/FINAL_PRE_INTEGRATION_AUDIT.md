# TIBU 2.0 pre-integration audit · 28 December 2026 IST

**NO-GO for production or a merge to main. GO for isolated rehearsal.** The owner approved F6 visually. Freeze all approved interactions, styling and motion. Keep the seven experimental interactions, push, F5J and reference branches outside this release. No product changes were made in this audit.

[Release procedure](PRODUCTION_DEPLOYMENT_AND_ROLLBACK.md) · [Launch and device checklist](LAUNCH_READINESS.md) · [Separate email proposal](F5J_TRANSACTIONAL_EMAIL_PLAN.md)

## 29 December IST · Controlled deletion passed on dev

This supersedes the 28 December deletion preflight. Production stays NO-GO. The owner reserved tibu-dev (lxsnktdqjwgiymlakwem) and stood by for reset. Each window began with the switch absent and an authenticated 404. Only disposable accounts participated. GitHub ran the frozen F6 commit 1b4e490d0069c8955c5902f0b6bed830567ea8af against hosted dev. No application deployment.

- [First run](https://github.com/daiwangk/TIBU_V1/actions/runs/52375664195) rejected a wrong password and resumed a staged job. The test incorrectly expected both fields to reset. The password cleared and the confirmation remained. Removed the switch, reloaded to confirm absence and verified fixture cleanup including two fallback object removals. Low severity test assumption, corrected only in the runner.
- [Passing run](https://github.com/daiwangk/TIBU_V1/actions/runs/52376097243) saw activation at 01:42:08 IST. Incorrect password returned 403 and the account was still authenticated. The test cleared the remaining confirmation and resubmitted with the right password. Seller deletion returned 200 at 01:42:19. A third disposable identity with an intentionally started deletion job resumed through the authenticated endpoint and returned 200. This covers pending-job recovery. No Storage provider outage was injected.
- All four seller tabs cleared stored authentication and exited settings. Old user lookup and refresh returned 403 and 400. All four buyer tabs retained authentication without reload. Home, search and business updated on interaction, anonymous listing lookup was empty and the conversation retained its earlier reply with no send control. Zero browser page errors.
- Removed ACCOUNT_DELETION_ENABLED immediately after the two deletions. A fresh secrets list showed no entry and the authenticated buyer received 404 unavailable at 01:42:32. Before teardown, zero avatar and business media objects, seller profiles, listings or recovery identities remained for the fixture. Cleanup verified zero test accounts, profiles, listings, threads and media with zero fallback object deletions. SQL confirmed 27 users including five synthetic identities, one synthetic-owned approval, no test shops or users and no deletion jobs. Both scheduled digest checks remain active. Validation branch returned to the F6 tree at 020e74c. Remove only the temporary GitHub Actions repository secret TIBU_DEV_SERVICE_ROLE_KEY.
- **Security review still open.** Across 307 Supabase records from 20:11:06–20:12:52 UTC on 28 December, no complete JWT, Supabase key pattern, long password/token field, wrong-password prefix, standalone nonhex 32-character password candidate or exact seeded reply matched. Exact disposable addresses appeared in 13 Auth logs and 13 Auth audit records only. Restrict access to these logs. The function gateway recorded one POST 403 and two POST 200s. Both Actions job logs screened negative for complete JWTs, Supabase key patterns, test addresses and reply text. No raw values or test artifacts published. Random passwords and tokens were discarded with the runner and were unavailable for byte-for-byte comparison. Keep that independent verification open for release.

## 28 December · Hosted deletion gate remains blocked

The temporary GitHub secret was present, masked and accepted by the fixture validator for tibu-dev lxsnktdqjwgiymlakwem. Both [first attempt](https://github.com/daiwangk/TIBU_V1/actions/runs/52346118196) and [correct-password confirmation](https://github.com/daiwangk/TIBU_V1/actions/runs/52346471040) used the frozen 1b4e490d application, four seller settings tabs in an isolated browser context and four signed-in buyer tabs on Home, Search, Business and the enquiry thread. Both reached the confirmation submit after the buyer listing and earlier reply appeared. Both were failed runs.

**High · launch blocker.** The SQL availability function returned true, but the deployed delete-account v7 handler returned HTTP 404 with code unavailable to the authenticated correct-password request. The deployed source matched the candidate. The disabled branch authenticates first and exits before checking the password. The tested runtime setting ACCOUNT_DELETION_ENABLED was therefore not the literal true. A missing setting and another value are indistinguishable here. The wrong-password attempt could not exercise retry. No password failure or key replacement is indicated.

- Each run uploaded one avatar and one business image (HTTP 200). Both objects, the seller profile and the listing remained before fallback cleanup. No deletion, invalidated seller sessions, rejected refresh, listing disappearance, retained buyer history after deletion, automatic Storage cleanup or hosted recovery pass can be claimed.
- Explicit cleanup removed both object pairs, users, profiles, listings and threads. The runner verified their absence. Dev SQL confirmed zero matching users/listings, zero pending deletion jobs and only the intended digest approval queued. Retain normal platform audit records. No trace or fixture artifact published.
- For 17:20:14–24 and 17:22:24–36 UTC, aggregate scans of event messages and attributes covered 73 and 118 rows. No fixture email, complete JWT, Supabase key pattern or long password/token field match. Gateway data included two OPTIONS 204 and two POST 404. This is pattern screening of failed attempts. Repeat private exact-value verification on an actual successful deletion.
- The service-role credential is unnecessary for digest observations. Remove the temporary repository secret outside an approved test window. Restore only for a controlled rerun. Do not rotate project keys for this failure.
- Before retry obtain dev-only authority to temporarily enable deletion for the project, record its previous state, control other access and restore it afterward. Verify an invalid password is rejected, then retry with the correct password and check seller tabs, stale tokens, four buyer views and Storage before fallback cleanup. Verify interrupted cleanup separately. Reconcile UI and server readiness under a separately approved correction if the mismatch remains.

## What was actually verified

GitHub comparison from main `cf2c474592a5748ad06493b2a492f4fbe1f92214` to #126 returned 25 ahead and zero behind. Every child was zero behind its named parent. All four are open drafts reported mergeable. Each row links to successful Actions runs. The seller column uses the separate review workflow. Mergeability is a snapshot, not release authorization.

| PR and base | Final head | Ahead | CI | Seller / buyer | Lighthouse |
|---|---|---:|---|---|---|
| [#123](https://github.com/daiwangk/TIBU_V1/pull/123) ← main | `3de8efdb9219e67a3a452b1bf9a585190742906a` | 12 | [52128285528](https://github.com/daiwangk/TIBU_V1/actions/runs/52128285528) | [52128281373](https://github.com/daiwangk/TIBU_V1/actions/runs/52128281373) | [52128285444](https://github.com/daiwangk/TIBU_V1/actions/runs/52128285444) |
| [#124](https://github.com/daiwangk/TIBU_V1/pull/124) ← #123 | `959854fa860a18386c6d1c2300f7fee16ffbed6b` | 5 | [52140488389](https://github.com/daiwangk/TIBU_V1/actions/runs/52140488389) | [52140481679](https://github.com/daiwangk/TIBU_V1/actions/runs/52140481679) | [52140488276](https://github.com/daiwangk/TIBU_V1/actions/runs/52140488276) |
| [#125](https://github.com/daiwangk/TIBU_V1/pull/125) ← #124 | `406e25656f51104af9caf0dab664ba59d280a3c6` | 2 | [52149943869](https://github.com/daiwangk/TIBU_V1/actions/runs/52149943869) | [52149938069](https://github.com/daiwangk/TIBU_V1/actions/runs/52149938069) | [52149943852](https://github.com/daiwangk/TIBU_V1/actions/runs/52149943852) |
| [#126](https://github.com/daiwangk/TIBU_V1/pull/126) ← #125 | `1b4e490d0069c8955c5902f0b6bed830567ea8af` | 6 | [52155365407](https://github.com/daiwangk/TIBU_V1/actions/runs/52155365407) | [52155360508](https://github.com/daiwangk/TIBU_V1/actions/runs/52155360508) | [52155365446](https://github.com/daiwangk/TIBU_V1/actions/runs/52155365446) |

The combined application was reviewed through the final source, migration texts, workflow definitions, GitHub job outputs and read-only dev queries. CI checked the synthetic merge 6b7ce20 of #126 into #125. Seller and performance logs identify 1b4e490d directly. The stale local G0 checkout lacks this commit and outbound Git failed. No local rerun or new live browser session is claimed. No production query or change. Hosted deletion and dev complaint HTTP workflows were skipped on all four heads. Conditional shell/component jobs were skipped on #126. No Pages deployment is established by these results.

### Daily digest · scheduled execution passed, positive delivery open

At tibu-dev lxsnktdqjwgiymlakwem, active job 2 invokes job_new_business_digest(5) daily at 05:00 UTC. On 28 Dec run 424 succeeded naturally from 05:00:00.237864 to 05:00:00.740388 UTC (10:30 IST). The new 28 Dec IST marker exists alongside the copied 27 Dec marker. Cron's “1 row” describes the SQL result, not a recipient. At inspection there were zero businesses with approval timestamps in the interval, zero queued approvals, zero retained in-app digest rows for that IST day, zero recipients and zero read markers. This is consistent with an empty batch. Rows can be deleted, so it cannot prove historical receipt or opening. No manual invocation, email or push.

To close this gate, authorize isolated dev fixtures before the next scheduled run. Save an opted-in buyer area before first approval, use one nearby new shop, an opted-out control and an out-of-radius control. Record queue counts before 10:30 IST, then cron result, one day marker, drained batch, one matching notification per eligible buyer, zero controls, correct shop count, inbox visibility after refresh, protected link and read state across relogin. Verify a different account sees nothing and unpublished shops disappear. Check no repeat next day without new approvals. Remove only test records under agreed cleanup authority. Keep identifiers and screenshots private.

## Findings and disposition

| Severity | Launch gate | Finding and closure |
|---|---|---|
| Critical | Block | Production schema, active flags, function versions, backups and compatible recovery build are unverified. An intermediate deploy could expose broken seller writes or unsupported notification links. Rehearse the complete sequence before approval. |
| High | Block | Build explicitly warns that Privacy, Terms and Laiba's Help, Privacy and Terms additions are incomplete. Require approved copy, dates and explicit disposition of additions, then recheck the build. |
| High | Block | Positive scheduled delivery remains unproven. Close the controlled test above. |
| High | Block | Confirm signup, recovery, contact handoff, populated listings, seller uploads, complaints and deletion against the intended configuration. Fixture passes cannot establish hosted identity, storage or cross-account authorization. |
| High | Block | Physical phone, tablet and assistive technology evidence is missing. Complete the checklist and resolve any inaccessible core path. |
| High | Decision | All five simulated LCP medians exceed 2.5 s. Require explicit acceptance or separate remediation and retest before launch. |
| Medium | Before integration | CONTRACT §7 allows rejected → approved. Adapter accepts republish for that transition and rejects direct approve. Existing UI maps correctly. Verify all callers and agree the contract wording before changing any caller. |
| Medium | Before integration | Historical benchmark 6957f835 uses an install reporting six moderate and one critical advisory. Isolate or replace that benchmark under review. Candidate full install reported six moderate, production-only audit zero. Triage development dependencies and recheck before release. |
| Low | Follow-up | #126 reports 453 named controls while PROGRESS recorded 447. Reconcile fixture revisions on the next sweep. Action runtime deprecation warnings also need maintenance. |

No critical application exploit was established. Severity reflects release risk. Keep any unresolved access or data-loss finding as a hard stop.

## Security and regression evidence

- All 32 regular public dev tables had RLS enabled. Notifications allow recipient read, update and delete, with only read_at granted for member updates. Application alerts additionally require current admin role. Demotion removes those alerts. The consent submission wrapper is member callable, its unchecked helper and alert triggers are closed to both browser roles. Digest job execution is denied to both. The recipient lookup uses invoker rights, current approval, preference and 5 km checks.
- Contact policies restrict direct access to owners. The reveal RPC is executable by anon but checks auth.uid() first and raises login_required. It checks approval, product association and a per-user hourly limit. Storage policies include owner writes and active-account guards. Policy inspection alone cannot verify every denial. Repeat with separate disposable roles, including revoked admin, stale session and non-owner media operations.
- The 27 Dec log records rollback suites and concurrent draft/rejection submissions with one pending event under contention. Historical #100 deletion and log evidence predates this stack. Repeat the hosted four-tab test, complaint origin checks and private exact-value log review for release. Retain only counts and outcome, never raw identifiers, credentials or messages.
- Final seller job passed registration, seven steps, saved contact recovery, interrupted edits, retries, photo failure, availability rollback, moderation, isolated reads, seller decisions, scoped digests, foreground polling, appearance persistence and account cancellation. Performance job also passed 405 route/width combinations, 46 discovery states, nine protected-link denials, keyboard focus, overlay cleanup and management state coverage. Test fixtures simulate network responses. Deletion cancellation is not deletion.
- Reviewed login sheet focus restoration, callback failure handling, complaint retry and empty paths, digest loading and empty states, theme storage fallback and the notification adapter. The prior F6 sweep reports 40 routes × 15 widths × two themes without document overflow. Widths include 360, 390, 430, 767, 768, 1023, 1024, 1280 and 1440 px. Emulated 200% text, reduced motion and safe insets passed. No full contrast, 44 px target or screen-reader certification.

## Performance

Initial / combined gzip bytes fell from 216,833 / 217,053 on main through 216,754 / 216,974 (#123), 216,727 / 216,947 (#124 and #125) to 216,383 / 216,632 (#126). Both final budgets have zero headroom. Five cold simulated mobile medians per route, #125 → #126, fixture data. Separate runs use different conditions and should not be chained as a field trend.

| Surface | LCP ms | CLS | TBT ms |
|---|---:|---:|---:|
| Home | 3811 → 3759 | 0 → 0 | 2 → 1 |
| Search | 3992 → 3994 | 0 → 0 | 0 → 0 |
| Category | 4281 → 4282 | 0 → 0 | 8 → 8 |
| Storefront | 4100 → 4099 | .002 → .002 | 0 → 0 |
| Product | 3823 → 3831 | .002 → .002 | 0 → 0 |

Prioritize cold Home hero and Category banner loading, then render-blocking styles, fonts and route/data timing. Preserve photography and design. Do not infer a cause from tiny paired differences.

Selected final CI lines from job 161275684221, with timestamps removed

```text
check-guards: OK (420 source files, 0 legacy allowlist entries)
Tests  648 passed | 1 skipped (649)
✓ built in 857ms
Scanned 220 production files, including lazy chunks. No server credential markers or source maps.
Inline JS inside HTML: 249 gzip bytes. Including entry chunks: 216632 gzip bytes.
Initial JS: 216383 gzip bytes across 11 chunks (ceiling: 216383).
```

The CORS suite conditionally limits one invalid-complaint test to submit-complaint. The production dependency audit is advisory in CI. Inspect its actual output on every new candidate.

## Controlled-window preflight · 28 December

**Hold before enabling.** The prior authenticated 404 proves only that the server value differed from the literal true. The public readiness RPC is a constant true. Neither reveals whether the setting was absent or explicitly set. Exact rollback means removing a newly added setting only if originally absent, or restoring the identical prior value if present. Record only the state and verification outcome in the report. Use a trusted operator with dev configuration access and a separate interruption recovery mechanism. The service-role credential used for disposable fixtures does not manage project secrets.

At 18:04 UTC zero session updates were observed over 30 minutes, with 22 Auth records outside the five reserved digest identities. No exclusive window or test-account restriction was established. Do not infer inactivity from this metric. Confirm a coordinated dev pause before opening this project-wide switch. Stay clear of scheduled jobs. Recheck queue identities before and after. No new accounts should be left waiting for an uncertain window.

### Why the previous cleanup step was red

The first runner captured one avatar, one business object, one seller profile and one shop **before** fallback. The cleanup script removed both objects, deleted the enquiry and fixtures, verified empty object prefixes and absent identities, profiles, listing and thread, and removed the runner fixture file. It then asserted that the earlier counts were already zero. That assertion failed as expected after a disabled deletion. See [the final check](https://github.com/daiwangk/TIBU_V1/blob/af15bf2617aa968b28531e864cd928f1ad2f9ab3/validation/cleanup.mjs). A later green fallback cannot count as automatic Storage deletion. The independent database recheck found no matching users or shops and no pending deletion jobs.

### Rerun and restoration requirements

1. Prepare disposable seller and buyer, distinct tabs and media before enabling. Verify the expected shop, retained reply and one object per bucket. Keep recovery identifiers private. Arm a separate reset before changing the switch. Abort on target drift, unverified original state or loss of reset coverage.
2. Reject an incorrect password without mutation, retry correctly, record the function result and immediately restore the original setting when endpoint testing ends, including on exceptions or cancellation. Check fresh management metadata and independently confirm the disabled response with a surviving disposable session and a non-destructive request. Never submit a valid delete for a real account.
3. Check all four seller tabs, stale access and refresh denial, public visibility, buyer history and read-only composer in the four original buyer documents. Inspect both Storage prefixes before fallback. Rehearse interrupted recovery only with a separate disposable fixture and controlled failure point.
4. Inspect the successful request window for sensitive values privately. Retain only counts. Record app assertions separately from unconditional cleanup and verify zero residues. Leave digest identities, queue and markers intact.

### Auth checks without email

Eleven assertions against the F6 helper source passed covering five auth-loop destinations, saved-item return, unconfirmed-account recognition, expired hash and query links, generic link error and clean callback. Confirmation and resend target /auth/callback and recovery uses /reset-password. These checks cannot establish configured SMTP, allowed redirect origins, real template behavior or delivery.

### 28 December · Signed-in baseline and controlled dry run

The tibu-dev dashboard showed only the two CORS settings under custom secrets. ACCOUNT_DELETION_ENABLED was absent. Exact restoration means **remove only the temporary key**, never leave an explicit false value. The disabled-state probe is an authenticated GET to the dev deletion handler. Expect 404 unavailable when disabled and 405 method_not_allowed when enabled. A 404 by itself cannot establish absence, so verify the dashboard independently. The setting covers the entire project.

The preflight found 22 non-digest Auth records and 39 sessions without an elapsed not-after time, no other session updates over the preceding 24 hours, and no other sign-ins associated with those sessions in seven days. Session counts do not prove active browser use or reserve the project. No action was taken on any of those identities.

[Controlled run 52356772477](https://github.com/daiwangk/TIBU_V1/actions/runs/52356772477) used a fixed F6 checkout and separate runner-only checks. Two preconfirmed disposable identities, one approved shop, an enquiry with an earlier reply, an avatar, a shop image and four tabs per identity were prepared. The runner required a disabled baseline and bounded its wait for the test window. The revised harness reports automatic removal separately from unconditional cleanup. No fixture credentials or screenshots are attached.

The job failed at the bounded wait for activation. The setting was never written. The authenticated preflight and end-of-wait probes returned 404 unavailable. The dashboard offered no automatic expiration and an independent operator or reset capability was not confirmed. No restoration was required or tested. No deletion POST was issued. Wrong-password handling, correct deletion, four-tab invalidation, public delisting, retained buyer history after deletion, service-driven Storage cleanup and hosted retry remain unverified.

The runner removed both uploaded objects and verified zero test users, profiles, listings, threads and media. A separate SQL check found no test accounts or shops, no pending deletion jobs, five digest accounts and one approval belonging to the reserved digest fixture. The temporary branch was returned to the F6 tree. The temporary service-role repository secret can be removed while awaiting a reserved window.

Between 18:20:56 and 18:23:48 UTC the log scan covered 287 records, including 40 function GETs returning 404. No complete JWT, Supabase key or long credential-field pattern matched. Over the wider fixture lifecycle (18:20:29–18:24:05 UTC), exact synthetic addresses matched six Auth audit records and six Auth log records, with no such matches in other sources. Treat those logs as sensitive. These results cannot clear the successful deletion log gate.
