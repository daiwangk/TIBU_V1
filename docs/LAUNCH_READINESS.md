# Launch-readiness checklist · 28 December 2026

**NO-GO.** The design is approved and the stacked build is fit for controlled rehearsal. No launch date can be supported yet. Allow at least one eligible daily cycle after test preparation plus a second observation for duplicate suppression. Client copy, production evidence and retests determine the remaining schedule.

[Audit and severity register](FINAL_PRE_INTEGRATION_AUDIT.md) · [Release order](PRODUCTION_DEPLOYMENT_AND_ROLLBACK.md) · [F5J decision](F5J_TRANSACTIONAL_EMAIL_PLAN.md)

## Evidence required for sign-off

- [x] F6 approved and interactions frozen. No new animation or redesign.
- [x] PR ancestry, applicable CI, paired performance and combined fixture regression reviewed.
- [x] Dev migration filenames and three new SQL bodies reconciled. Natural empty batch observed.
- [ ] Engineering — Positive digest and negative controls on dev. Capture aggregate evidence privately.
- [ ] Engineering — Confirm production history, consent, function versions, flags, cron, media policies, origin restrictions and rollback build compatibility with the release operator.
- [ ] Engineering — Rehearse exact ordered migration path and recovery on an isolated restore. Resolve any quote migration gap without enabling quotes.
- [ ] Engineering — Run hosted complaint and deletion suites including four-tab stale sessions, owner isolation, retries, media recovery, fixture cleanup and redacted log checks. Confirm no secret values in artifacts.
- [ ] Engineering — Confirm seller approval action mapping, actual role loss, protected links and account switching. Review development advisories and the historical benchmark risk.
- [ ] Engineering — Verify signup, email confirmation, recovery, deep links and delivery limits. Use approved test addresses only after separate send authorization. Auth mail is independent of F5J.
- [ ] Product — Complete device matrix below. Require zero unresolved data exposure, lost work or inaccessible core flows.
- [ ] Product — Accept the current LCP gap explicitly or approve a measured fix and repeat the five-route comparison. Preserve approved visuals.
- [ ] Client — Record written decisions below. Obtain a separately authorized content patch and verify build warnings are cleared.
- [ ] Release lead — Confirm all checks on one final tree, reviewed differences, private evidence, maintenance window, rollback authority, operator availability and stop conditions.
- [ ] Owner — Separately authorize integration, release steps, monitored smoke and recovery. Record actual IDs after release. Never infer authorization from this checklist.

## Laiba's decisions and deliverables

Treat these as missing evidence unless a more recent written decision exists. Record decision, owner, date and link privately. Do not ask for passwords or keys in a message.

| Priority | Request |
|---|---|
| Required | Supply final Privacy and Terms text, effective dates and Help/Privacy/Terms additions or an explicit “no additions”. Include admin access to enquiries, contact disclosure, location and digest preferences, complaints, account deletion and retention. Confirm seller consent wording/version with the responsible reviewer. |
| Required | Confirm Laiba Merchant as grievance owner, monitored support email, whether to publish a support phone, escalation cover, moderator roster and response expectations. |
| Required | Confirm authentication sender ownership, Resend account access through secure delegation, monitored reply address and D12 email confirmation. Keep confirmation on unless a separate decision changes it. Confirm quota and who approves any expense. |
| Required | Supply launch sellers, approved photos, price and area data, categories, product details, permission to publish and public Instagram Reel links where used. Verify populated listings and agree the minimum launch inventory and launch area. |
| Required | Confirm launch category list, Home Food hidden from seller selection with its old URL retained, manual Available Today reset at midnight IST, and handling of edits to approved shops. Confirm login expectations for saving, reviews and enquiries against the signed scope. |
| Required | Confirm the in-app-only launch if push remains deferred, document any required scope notice, and accept the 5 km saved-area digest schedule. Agree what ships if seller video links are unavailable. Keep quotes and experimental features out unless separately approved. |
| Required | Approve the launch window, support coverage, decision maker for rollback and any accepted performance exception. Confirm acceptance and handover milestones with the owners. |
| Can defer with existing design | Confirm final logo asset or acceptance of the current mark and disposition of the six category taglines. Keep existing approved presentation unless a separate change is requested. |
| Separate | Decide on F5J templates, recipients, sender, budget and pilot. No marketing, paid upgrade or DNS authority follows from launch approval. |

Signed Rev2 §6 already confirms guest browsing/search, gated contact, per-product custom fields and simple average ratings. No new vote is needed on those. Seller video links are distinct from the excluded Discover feed. Check older project-log reminders against written decisions before reopening them.

## Physical-device session sheet · F6 1b4e490d

Use this alongside the checklist below. Keep completed sheets private. Use a trusted, existing HTTPS dev build or an isolated build on a trusted network served to the test phone. Verify the build revision, Supabase mode and only lxsnktdqjwgiymlakwem before signing in. No hosted preview is supplied or authorized by this document. Stop if the build points elsewhere. A local network address without secure context cannot certify browser features requiring HTTPS.

Record device model, OS, browser version, viewport, zoom, accessibility mode, date, build SHA and tester. For each row record Pass / Fail / Blocked, observed result and redacted evidence. Avoid real user data. Do not use the scheduled digest accounts or the CI fixtures, which are reserved for automation.

| Session | Steps | Pass condition |
|---|---|---|
| Android Chrome + TalkBack | Guest / → /search → populated listing → Save → cancel → Back. Rotate and repeat with enlarged text. | Logical focus order, announced actions, no clipped control, original list position and no private contacts. |
| iPhone Safari + VoiceOver | Change appearance at /profile, reload, use gallery, open keyboard in /enquiries, background and return. | No trapped focus or cut-off input. Theme persists, draft survives interruption and refresh does not duplicate messages. |
| Tablet + physical keyboard | Open /seller then /seller/onboarding, restore a saved draft. With a separate test admin open /admin, inspect a synthetic application and cancel a decision with Escape. | Tab order is predictable, dialog returns focus and Cancel performs no write. |
| Buyer and seller on separate devices | Test synthetic enquiry and reply. Reconnect after airplane mode. Open /notifications and /notifications/preferences. | One reply, recipient-only read state, no unsolicited push prompt. Never contact a real seller. |
| Account safety | Open /profile/settings and cancel the warning. Open /profile/complaints and verify role separation. | Cancellation preserves the account. Never run destructive actions against a personal account. |

For auth testing use only preconfirmed disposable identities. Do not submit signup, resend or forgot-password forms during the no-send period. Inspect invalid-link handling at /auth/callback and /reset-password without pasting real tokens. Record separately whether the keyboard covers the action button, focus returns after a modal, 200% text remains usable and a screen reader announces errors. Never attach unredacted recordings to GitHub.

## Authentication readiness · dev only

Dev Auth settings report email enabled, signup allowed and automatic confirmation disabled. The hosted test signs in preconfirmed disposable identities. In the candidate, signup and resend use /auth/callback and recovery uses /reset-password. The site origin uses VITE_SITE_URL or the page origin. Check the authorized dev URL allowlist for both exact destinations, especially when a phone accesses a different origin. Keep dev links separate from production.

Before clearing email readiness, obtain confirmation of sender ownership, monitored reply mailbox, SMTP configuration, quota, template links and redirect allowlist. With separate send approval verify one confirmation, one recovery, expiry, replay rejection, password reset and return to the intended action on a real phone. Record delivery separately from provider acceptance. No F5J dependency or evidence of actual delivery is implied.

### Signed-in dashboard verification · dev only

Email signup and Confirm email are enabled. Custom SMTP is off and the dashboard shows default templates. The documented [Supabase default sender](https://supabase.com/docs/guides/auth/auth-smtp) is restricted to team recipients and has a documented limit of two messages per hour at review time. This is a provider default, not a measured quota. Treat external signup and recovery delivery as unverified.

The dev Site URL is https://tibu-app.pages.dev. Its allowlist includes http://localhost:5173, http://localhost:5173/**, https://tibu-app.pages.dev/** and https://*.tibu-app.pages.dev/**. The configured fallback points at a live site. An arbitrary phone LAN address and the test runner's random loopback port are not listed. Before any future send verify that the exact return origin belongs to a dev-only build with both /auth/callback and /reset-password covered. Never follow a dev token to a live host. No redirect change or mail was authorized here.

## Real-device test card

Use a verified dev build, disposable identities and synthetic listings only. Never submit a real complaint, call a seller, send WhatsApp, request real mail or delete an actual account. Use cancel at external handoff. Controlled destructive or delivery tests need their own approval.

Test on Android Chrome with TalkBack, iPhone Safari with VoiceOver, and a tablet in portrait and landscape with a hardware keyboard. Include desktop keyboard-only Chrome. For each row record device, OS, browser version, viewport, build SHA, role, expected and actual result, pass/fail, and a private redacted screenshot if needed. Mark unavailable cases untested.

- [ ] Cold start and reload. Check onboarding, back, rotation, display cutouts, bottom bars and no blocked taps. Test System, Light and Dark after relaunch, denied storage and reduced motion.
- [ ] Enlarge text to 200%, zoom and rotate with keyboard open. Confirm readable contrast, visible focus, 44 px controls, logical reading order, useful photo descriptions and announced errors. Check modal focus containment, Escape or Back, and return to the opener.
- [ ] Guest browse, search, open category and old food link, scroll a real list, return to the same position. Check missing media, fast gallery reversal, prices and direct product/shop links.
- [ ] Tap Save, Call and WhatsApp as guest. Confirm login appears without exposing contacts. Cancel and verify focus. With an authorized test session check Save resumes once, Call opens the dialler and WhatsApp contains product name, rupee price and /p/ link. Cancel before sending.
- [ ] Verify expired callback, retry, relaunch, sign-out across tabs and browser Back. Confirm previous private data disappears. Use separately authorized auth tests for valid confirmation and recovery.
- [ ] Buyer save and Undo, recent and connected lists, review, enquiry, failed message retry and foreground refresh. Confirm one reply without duplication and no unrelated account access.
- [ ] Seller complete seven steps, exit and resume, omit contacts, follow correction to step 3, add product and replace failed photo. Interrupt connectivity, recover inputs, resubmit and verify availability rollback.
- [ ] Admin reject with reason, verify seller correction and resubmission, approve, unpublish and republish. Confirm pending count differs from unread count. Check second admin read independence and revoked-role denial.
- [ ] Verify opted-in nearby inbox, one alert, correct shops, read persistence and stale-link fallback. Check opt-out and distant accounts. No push prompt on page load.
- [ ] Open Report, My complaints, authorized moderation, Help, policies and Delete account. Verify cancel and access boundaries. Test actual writes only in approved disposable suites.
- [ ] Repeat loading, empty, offline/error, retry and populated states on critical routes. Switch Wi-Fi to mobile data, background and resume. Record stuck controls, unexpected redirects and lost drafts.

## After launch

Track real-user loading by route with approved privacy controls, review support reports and digest counts, maintain CI actions, reconcile control-count evidence and plan separate fixes for nonblocking issues. F5J, push enablement and quote rollout each need their own decision.
