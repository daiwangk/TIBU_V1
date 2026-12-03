# G8 original audit closure

The tracked baseline is [the original codebase audit](CODEBASE_AUDIT.md#5-bugs--broken-functionality) and [its original sign-off table](build/07_QA_AND_SIGNOFF.md#3-audit-bug-closure-table-show-this-at-milestone-1). Every entry in that sign-off table appears below, with its grouped re-check expanded into separate rows. The following table accounts for the additional findings in the source audit's partial-feature, responsive UI and production-readiness tables. “Fixed” describes the reachable rebuilt app; “deferred” leaves an explicit launch or separate-work item.

| Original item | Status | PR | Reason |
| --- | --- | --- | --- |
| Undefined `selectedSellerProduct` | Fixed | #55 | Seller edit resolves the product from the URL and shows an unavailable state for an unknown ID. |
| Missing seller sub-routes | Fixed | #55, #88 | Products, videos, reviews and business editing are actual routes. Seller posts remain outside Phase 1. |
| Catalog WhatsApp and Call unusable | Fixed | #28, #86 | Authenticated contact reveal supplies the destination. Public catalog data stays phone-free. |
| Fashion price/distance filters broken | Fixed | #86 | Shared category filters use numeric ranges and support nearest-first with a location. |
| Handmade price filter reads `priceValue` | Fixed | #86 | Handmade uses the same numeric search contract and coverage as other categories. |
| Broken orphaned splash screen | Fixed | #65 | The splash route and missing-asset imports are absent from the rebuilt app. The initial loader is shared. |
| Seller registration not connected | Fixed | #48–#51, #88 | The seller gate and onboarding read and save the current seller’s shop. |
| Crochet omitted from Search | Fixed | #86 | One catalog service and canonical taxonomy feed Search and Category. |
| Discover heart is a no-op | Won’t fix | #3 | The standalone Discover experience is outside the Phase 1 scope. |
| Reel actions are no-ops | Won’t fix | #3, #55 | The standalone reel viewer was removed. Supported business/seller video embeds remain. |
| OfferDetails contact buttons have no handlers | Won’t fix | #3 | Offers are outside the Phase 1 scope. |
| Notification vs Offers data mismatch | Fixed | #62 | Notifications now come from the notification service and validate their destination. Legacy offer notifications were removed. |
| `profileStats.addresses` always zero | Won’t fix | #3 | Address-book management is outside Phase 1. Search location is supported separately. |
| `console.log` in the Saved production path | Fixed | #30, #62 | The old Saved and notification implementations were replaced, and the legacy debug paths removed. |
| Bottom nav overlaid every screen | Fixed | #82, #86 | BottomNav is conditional and in flow on mobile. Desktop uses the top header. |
| Unused `sellerMode` in Product | Fixed | #55 | Seller and public Product routes have separate ownership and role checks. |
| Business ID casing inconsistent | Fixed | #86 | Routes use canonical slugs; the data contract separates slug and record ID. |
| `giftBusinesses` export differs from filename | Won’t fix | #86 | The private mock fixture name is no longer an app dependency; the adapter exposes a stable contract. |
| Fixed-width product cards overflow | Fixed | #86 | Responsive grids and independently scrollable phone rows use shared card proportions. |
| Arial hardcoded | Fixed | #62, #79 | Current routes use Nunito/Nunito Sans via the shared heading/body tokens. |
| Re-check: Linux case-sensitive build failure | Fixed | #65 | Linux checks build the current app and run path-case guards. |
| Re-check: white screen on render failure | Fixed | #65 | ErrorBoundary contains a fatal render path. |
| Re-check: hidden lint errors | Fixed | #65 | CI includes ESLint and source guards. |
| Re-check: state-only entity navigation | Fixed | #86 | Product, Business and Category accept direct links with URL identifiers. |
| Re-check: service signature mismatch | Fixed | #65 | Both adapters are checked against the service contract. |
| Re-check: multiple category taxonomies | Fixed | #86 | Discovery shares the canonical adapter taxonomy. |
| Re-check: random distances | Fixed | #86 | Distances are supplied deterministically by the service with a selected origin. |

## Additional findings in the original audit

| Original item | Status | PR | Reason |
| --- | --- | --- | --- |
| §4.2 Static notifications | Fixed | #56, #62 | Authenticated inbox, read state and typed destinations use service hooks. |
| §4.2 Notification preferences only in local state | Fixed | #62, #87 | Both URLs read account preferences. Unsupported and denied push have browser coverage. |
| §4.2 Help claims local submission succeeded | Fixed | #89 | Help uses the approved email configuration when supplied and exposes a missing state now. |
| §4.2 Profile logout only navigates Home | Fixed | #29, #87 | Logout uses account sign-out and auth-store transition. |
| §4.2 Profile reviews/address counters hardcoded | Won’t fix | #3, #61 | Business reviews are live. The old address-book and profile counters are outside the agreed feature set. |
| §4.2 Seller actions show placeholder alerts | Fixed | #55, #88 | Edit and upload use actual form and moderation flows. |
| §4.2 Emoji-only media | Fixed | #55, #79 | Images have real asset URLs or an accessible placeholder. Seller photos and supported reels use their actual flows. |
| §4.2 No authentication | Fixed | #21, #26, #87 | Auth store, login, signup, recovery and role gates exist. Live device/email verification is still pending. |
| §6.2 Excessive 40px mobile padding | Fixed | #82, #86, #87 | Shared screen gutters and content widths replace the old fixed padding. |
| §6.2 Discover cards clipped by nav | Won’t fix | #3 | Discover was removed from Phase 1. |
| §6.2 Fixed 390×844 splash frame | Fixed | #65 | The old splash frame does not render in the rebuilt app. |
| §6.2 Phone-only card sizing | Fixed | #86 | The layouts share cards, grids and responsive scrollers. |
| §6.2 Small touch targets | Fixed | #90 | The route sweep checks rendered target dimensions. Inline text links retain their reading-flow exception. |
| §6.2 No tablet layout | Fixed | #82, #86 | The shell and grids apply their responsive breakpoints. |
| §6.2 Desktop stretched phone layout | Fixed | #82, #86, #88 | Desktop has its own header and content width, with dedicated card/detail layout. |
| §6.3 Ad-hoc JSX inline styles | Fixed | #79, #80, #90 | Tailwind and CSS tokens cover layout and visuals. Measured viewport variables for dialogs and the composer remain dynamic. |
| §8 Hardcoded API keys | Fixed | #65 | No client service-role key is introduced. Build guards cover unsafe environment configuration. |
| §8 Prototype OTP and demo phone credentials | Fixed | #21, #26, #55 | The prototype credential handlers were replaced by Auth and seller services. Test fixtures are explicitly scoped. |
| §8 Missing env setup | Fixed | #65 | The project has build bindings and an environment example. |
| §8 Sensitive data in localStorage | Deferred | — | Session persistence and privacy policy require separate production sign-off. This frontend pass did not alter the auth model. |
| §8 Minimal input validation | Fixed | #26, #55, #68 | Forms validate inputs and API paths enforce the service and database contract. This is not a general security sign-off. |
| §8 Client-only role trust | Fixed | #58, #65, #88 | Role guard UX is backed by database access controls. |
| §8 Dependency findings | Deferred | — | The advisory-only production dependency check reported high findings for React Router and Vite. Dependency changes and applicability review are outside this PR. |
| §8 Missing installed dependencies in handoff | Fixed | #65 | A lockfile and CI install reproducibly before lint, tests and builds. |
| §8 HTTPS/CORS/CSP production checks | Deferred | — | Deployment configuration and headers need environment verification before launch. |
| §8 Demo PII and phone exposure | Fixed | #28, #65 | Public catalog response shapes exclude contact numbers; authenticated contact reveal is the supported flow. |

See the [route inventory](G8_ROUTE_INVENTORY.md) for browser coverage and the [release report](G8_RELEASE_REPORT.md) for pending devices and client inputs.

## Visual refresh follow-through

| Item | Status | PR | Reason |
| --- | --- | --- | --- |
| Coral strokes in the wordmark/favicon | Fixed | #79, #90 | Source review confirms the plum wordmark and plum/cream favicon without coral strokes. |
| Unlabelled overlay behavior and Escape focus | Fixed | #80 | Native overlay regression suite checks Escape and focus return. |
| Last detail line behind mobile contact actions | Fixed | #81, #86 | Both detail pages retain their contact bar clearance and large-text regression. |
| Sticky header hides keyboard focus and anchors | Fixed | #82 | Skip link and focus clearance are verified in shell tests. |
| Direct Search Back and reversed ranges | Fixed | #86 | Hosted browser tests verify both. Real-phone checks remain pending. |
| Review stars and mobile results/empty states | Fixed | #86 | Keyboard-operable stars and shared discovery states. Real-keyboard review remains on the device list. |
| Account, Saved, inbox and push state gaps | Fixed | #87 | Browser-only cases include sign-in, notification aliases and focus. |
| Seller uploads, profile recovery and admin moderation | Fixed | #88 | Role, retry, draft retention and approval cases are covered with fixtures. |
| Placeholder support address and legal copy | Deferred | #89 | Routes show a missing/draft state; the client inputs are still needed. |
| Product startup request regression | Fixed | #89 | The two eager error helpers share one chunk again. |
| Final Safari/device verification and Laiba’s list | Deferred | #90 | Requires physical devices or client inputs. |
