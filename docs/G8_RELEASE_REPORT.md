# G8 release report

Production gzip, cold-start requests and the three-route Lighthouse comparison are recorded below. See also the [route matrix](G8_ROUTE_INVENTORY.md) and [original audit closure](G8_AUDIT_CLOSURE.md).

## Bundle and cold starts

The production budget starts from G7 on `main`. The CI ceiling measures the static entry graph, and the request table uses the first cold navigation in the comparative fixture. [G8 PR and final checks](https://github.com/daiwangk/TIBU_V1/pull/90).

| Gzip asset group | G7 | G8 measurement |
| --- | ---: | ---: |
| Initial JS | 234,210 B | 234,192 B |
| Other JS | 156,854 B | 157,025 B |
| Emitted CSS | 14,547 B | 14,604 B |

| Route | Before JS / CSS / font | After JS / CSS / font |
| --- | ---: | ---: |
| Home | 14 / 1 / 7 | 14 / 1 / 7 |
| Search | 25 / 1 / 5 | 25 / 1 / 5 |
| Product | 27 / 1 / 4 | 27 / 1 / 4 |

Throttled mobile medians from three cold navigations per route and build. Repository CI measured 14 initial JS chunks and passed 588 tests. Chromium passed 369 route/width checks and the forced-state and overlay suites. [Repository CI](https://github.com/daiwangk/TIBU_V1/actions/runs/47180978588) · [Lighthouse and browser suites](https://github.com/daiwangk/TIBU_V1/actions/runs/47180978592).

| Route | Before LCP | Before CLS | Before TBT | After LCP | After CLS | After TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 753 ms | 0.001 | 82 ms | 754 ms | 0.001 | 53 ms |
| Search | 3159 ms | 0.000 | 75 ms | 3156 ms | 0.000 | 51 ms |
| Product | 3151 ms | 0.000 | 63 ms | 3140 ms | 0.000 | 54 ms |

The unused Vite template hero image and public icon sheet were removed after a usage search found no app, HTML, function or test references. A build of the removal passed. The unreferenced logo asset remains available as possible client material.

## Launch blockers

- Client-approved support email. Help has no email link while it is unset.
- Approved Privacy and Terms copy. Both pages retain draft notices and builds warn about missing client content.
- Laiba’s client additions list or confirmation that the affected pages need no additions.
- Safari coverage and the remaining physical-device and live dev checks below.

The existing CI dependency audit is advisory-only and reported high findings for React Router and Vite. Dependency triage remains separate from the frontend sweep.

## Device checks pending

- [ ] Grievance and consent on dev. On a phone, report a public listing as a guest and report a thread as a signed-in participant. Verify Escape or Android Back, focus return, the email keyboard, and complaint ID copy. In iOS Safari, repeat the report and seller consent flows. On desktop dev, verify admin review and the reporter's visible reply.

- [ ] Open a Search link in a fresh phone tab and use the in-app Back arrow. It should return to Home.
- [ ] Open a Search link with `price=999-100` and check that Filters shows ₹100–₹999.
- [ ] Tap review stars, open the on-screen keyboard in the review text field, and verify the sheet remains usable. With a physical keyboard, focus a star and check arrow navigation.
- [ ] Increase the phone's text size and scroll Product and Business to the bottom. The final line should clear the contact bar.
- [ ] Search for nonsense and check the empty illustration and message.
- [ ] Repeat the applicable checks in Safari. On iOS, check sheet dismissal, nested confirmation, focus return, background scroll locking, keyboard resize and contact-bar clearance.
- [ ] Run a screen-reader pass on navigation, tabs, rating inputs, loading/error announcements and dialogs.
- [ ] On dev with authenticated accounts, verify Call, the prefilled WhatsApp handoff and an enquiry reply through live services.

### G5 · Account and Messages ([#87](https://github.com/daiwangk/TIBU_V1/pull/87))

- [ ] Open the on-screen keyboard on login, signup and password reset. Check field focus, error visibility and access to the submit button.
- [ ] Open and close the keyboard in a thread. Check that the composer stays visible and an incoming reply leaves an older reading position in place.
- [ ] Use a keyboard to unsave items. Focus should move to a remaining item or to the empty-state link after the last removal.
- [ ] Check email and password autofill with a real password manager, including the new-password fields.
- [ ] On dev, complete email confirmation and exercise a password reset. Follow both email links and verify login with the updated password.

### G6 · Seller and Admin ([#88](https://github.com/daiwangk/TIBU_V1/pull/88))

- [ ] On a phone, add seller onboarding photos from both the camera and gallery. Retry a failed upload and check that Next stays disabled while the upload is running.
- [ ] On desktop dev, approve and reject test applications. Check the confirmation, rejection reason, action result and updated status.
