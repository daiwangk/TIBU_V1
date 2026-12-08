# G8 route inventory

`src/App.jsx` declares 44 route entries that render a screen. The pathless AppShell and the seller and admin layouts wrap the entries below. The index entries for those two layouts are listed as `/seller` and `/admin`. Customer fixtures exercise signed-in views. Public routes retain their guest behavior.

Desktop uses the shell header at 1024px and above. "Mobile nav" means BottomNav below 1024px. The route matrix covers **360, 390, 430, 767, 768, 1023, 1024, 1280 and 1440 CSS px**. The forced-state and overlay suites exercise the states named below on representative viewports. Static routes do not need data spinners or fetch-error UIs.

| App.jsx route | Role exercised | Mobile nav | States covered | Widths tested |
| --- | --- | --- | --- | --- |
| `/` | Public | Shown | Home rows and shortcuts load individually, render data/empty/error, and retry on failure. | All nine |
| `/search` | Public | Shown | Idle search and product/business results. Loading, empty, error and populated results. | All nine |
| `/saved` | Customer | Shown | Product and business tabs. Loading, empty, error and populated. | All nine |
| `/recent` | Customer | Shown | Loading, empty, error/retry and populated account history. | All nine |
| `/connected` | Customer | Shown | Loading, empty, error/retry and populated account history. | All nine |
| `/profile` | Customer | Shown | Loading, missing-profile, error/retry and populated; guest sign-in prompt on Profile. | All nine |
| `/profile/edit` | Customer | Shown | Loading, missing-profile, error/retry and populated; guest sign-in prompt on Profile. | All nine |
| `/profile/settings` | Signed in | Shown | Capability loading, unavailable and error/retry. Deletion confirmation, interrupted cleanup, retry and success. | Route matrix and 390 px retry and sign-out check |
| `/profile/complaints` | Customer | Shown | Received complaints, status and replies; loading, empty and error. | Route matrix |
| `/enquiries` | Customer | Shown | Loading, empty, error/retry and populated; buyer/shop tab where applicable. | All nine |
| `/enquiries/:threadId` | Customer | Hidden | Loading, unavailable conversation, error/retry and populated; empty messages within a thread. | All nine |
| `/notifications` | Customer | Shown | Loading, empty, error/retry and populated. | All nine |
| `/notifications/settings` | Customer | Shown | Loading, unavailable profile, error/retry and populated; unsupported push has a fallback. | All nine |
| `/notifications/preferences` | Customer | Shown | Loading, unavailable profile, error/retry and populated; unsupported push has a fallback. | All nine |
| `/privacy` | Public | Shown | Configured fixture and missing configuration/draft. Async data states do not apply. | All nine |
| `/help` | Public | Shown | Configured fixture and missing configuration/draft. Async data states do not apply. | All nine |
| `/grievance-redressal` | Public | Shown | Officer contact and complaint instructions. | Route matrix |
| `/terms` | Public | Shown | Configured fixture and missing configuration/draft. Async data states do not apply. | All nine |
| `/about` | Public | Shown | Static copy. Async data states do not apply. | All nine |
| `/login` | Guest | Hidden | Ready form, validation errors and pending submit; success depends on action. | All nine |
| `/signup` | Guest | Hidden | Ready form, validation errors and pending submit; success depends on action. | All nine |
| `/forgot-password` | Guest | Hidden | Ready form, validation errors and pending submit; success depends on action. | All nine |
| `/reset-password` | Customer | Hidden | Waiting, invalid or expired link, and valid fixture. Live email delivery is a device/dev check. | All nine |
| `/auth/callback` | Customer | Hidden | Waiting, invalid or expired link, and valid fixture. Live email delivery is a device/dev check. | All nine |
| `/p/:productId` | Public | Hidden | Loading, unavailable entity, error/retry and populated. | All nine |
| `/b/:slug` | Public | Hidden | Loading, unavailable entity, error/retry and populated. Product/video/review empty states. | All nine |
| `/category/:slug` | Public | Shown | Loading, unavailable category, error/retry and populated. Empty/error results by tab. | All nine |
| `/sell` | Public | Shown | Guest landing plus signed-in profile loading, missing, error and ready. | All nine |
| `/seller` | Seller | Hidden | Seller gate loading/error/no shop; figures loading, empty, error/retry and data. | All nine |
| `/seller/onboarding` | Seller | Hidden | Seller gate loading/error/no shop and configured wizard; all seven steps checked separately. | All nine |
| `/seller/products` | Seller | Hidden | Seller gate loading/error/no shop. Empty and populated list. | All nine |
| `/seller/products/new` | Seller | Hidden | Seller gate loading/error/no shop. Ready and upload pending/error/retry; unknown edit ID unavailable. | All nine |
| `/seller/products/:id` | Seller | Hidden | Seller gate loading/error/no shop. Ready and upload pending/error/retry; unknown edit ID unavailable. | All nine |
| `/seller/videos` | Seller | Hidden | Seller gate loading/error/no shop. Empty and populated videos. | All nine |
| `/seller/business` | Seller | Hidden | Seller gate loading/error/no shop. Ready forms and photo failure/retry. | All nine |
| `/seller/enquiries` | Seller | Hidden | Seller gate plus loading, empty, error/retry and populated inbox. | All nine |
| `/seller/enquiries/:threadId` | Seller | Hidden | Seller gate plus loading, unavailable, error/retry and populated thread. | All nine |
| `/seller/reviews` | Seller | Hidden | Seller gate plus loading, empty, error/retry and populated reviews. | All nine |
| `/seller/*` | Seller | Hidden | Guard recovery or protected 404. No async 404 data. | All nine |
| `/admin` | Admin | Hidden | Loading, empty, error/retry and populated. | All nine |
| `/admin/complaints` | Admin | Hidden | Filtered complaints, review and audit history; loading, empty and error. | Route matrix |
| `/admin/applications/:businessId` | Admin | Hidden | Loading, unknown ID, error/retry and populated. | All nine |
| `/admin/*` | Admin | Hidden | Guard recovery or protected 404. No async 404 data. | All nine |
| `/dev/ui` | Public | Hidden | Developer-only visual examples of loading, empty and error. No async page data. | All nine |
| `*` | Public | Shown | Static not-found view with Home link. | All nine |

## Accessibility and consistency checks

- The route matrix checks one h1 and one main, keyboard activation of the skip link, controlled IDs, names for icon controls, and horizontal overflow. Focus visibility and clearance, 44px targets and contrast are also inspected at their rendered sizes. Native dialog Escape and focus return are exercised by the overlay suite.
- Cream text pairs use ink, body, primary or muted. Plum uses white. The original muted/mint (4.13:1) and sage-strong/mint (4.05:1) and sage-strong/lime (4.47:1) pairs now pass at 4.73:1, 4.78:1 and 5.27:1. White on decorative sage remains a prohibited text pair at 3.54:1.
- The current brand wordmark and favicon carry no coral strokes. Navigation glyphs use the 20/24px scale and standard stroke, and the previous fixed 72px values use the existing spacing scale. Source inspection found no JSX inline styles. Native-dialog and composer viewport CSS variables track the keyboard.
- 44px sizing uses the native input’s associated label when that is the clickable control. A hidden skip link is measured after keyboard focus makes it visible. The conversation’s shop link and the focused skip link have a 44px minimum height.
- Device evidence is separate from Chromium emulation. See the [pending physical-device checklist](G8_RELEASE_REPORT.md#device-checks-pending).

## State fixtures

`scripts/verify-routes.mjs` checks the route list against App.jsx and this table. It uses the mock adapter's test fixture with no production requests. The discovery, account, management and static-content suites cover forced responses, aliases, role denial, all onboarding steps, and retry or empty UI as applicable.
