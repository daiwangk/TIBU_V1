# F6 review and rollback

Review only. Base #125 at 406e2565, after #123 and #124. No merge or production deployment authorized.

## Evidence

- See #126 checks for the exact candidate. Compare both production gzip numbers, HTML script bytes, five paired Lighthouse cold runs per surface, CLS and blocking time. Compare screenshots of the same route at 390 × 844 and wide admin layouts. Cold Lighthouse runs use simulated mobile conditions and fixture responses.
- Five static routes use the reading layout. Do not change or remove draft notices. Test /profile/complaints and /admin/complaints with separate roles, /auth/callback with invalid and valid sessions, /seller/enquiries/:threadId with failed send and scroll return, and /seller/reviews empty and populated.
- Open Profile as guest and member. Select System, Light and Dark, reload each, and check direct links. Test storage denied, native autofill, offline failures, orientation, large text and motion reduction. No onboarding delay or forced theme animation. Check Back during a photo transition and rapidly reverse gallery direction.
- Review controls and stored sample data must stay outside the release artifact. A fictional role change cannot prove backend authorization. Use separate disposable development identities for hosted validation. Do not copy credentials or customer messages into the review.
- Gate release on physical phone and tablet keyboard, safe-area, screen-reader and contact-handoff checks, approval of legal content, the scheduled digest report, migration sequencing and owner review. Record exact OS and browser versions and open issues. Never treat screen counts as production sign-off.

## Rollback

Before integration, close or revert the F6 draft independently. No F6 database, service, DNS or hosting changes. Earlier builds ignore the tibuTheme preference. Preserve user drafts and sessions.

Before any separately authorized deployment, record the current compatible Pages deployment ID, commit, release flags and database versions. On a broken startup, access leak, lost input, broken contact or significant performance regression, pause rollout and restore the last compatible deployment under release authority. Verify both domains read-only, including auth return, role redirects, catalogue and static deep links. Keep migration history and notifications intact. Any database repair needs a separate forward migration and approval. For the private review keep earlier versions available and restore the prior private index if needed.
