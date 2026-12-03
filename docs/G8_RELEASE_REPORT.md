# G8 release report

The G8 PR holds the exact before/after production gzip measurements, cold-start request counts and the three-route Lighthouse comparison from CI. See also the [route matrix](G8_ROUTE_INVENTORY.md) and [original audit closure](G8_AUDIT_CLOSURE.md).

## Bundle and cold starts

The production budget starts from G7 on `main`. The CI ceiling measures the static entry graph, and the request table uses the first cold navigation in the comparative fixture. [G8 PR and final checks](https://github.com/daiwangk/TIBU_V1/pull/90).

| Gzip asset group | G7 | G8 measurement |
| --- | ---: | ---: |
| Initial JS | 234,210 B | 234,201 B |
| Other JS | 156,854 B | 157,051 B |
| Emitted CSS | 14,547 B | 14,603 B |

| Route | Before JS / CSS / font | After JS / CSS / font |
| --- | ---: | ---: |
| Home | 14 / 1 / 7 | 14 / 1 / 7 |
| Search | 25 / 1 / 5 | 25 / 1 / 5 |
| Product | 27 / 1 / 4 | 27 / 1 / 4 |

Throttled mobile medians from the [route-audit comparison](https://github.com/daiwangk/TIBU_V1/actions/runs/47179931119). The final head's comparison is attached to the PR.

| Route | Before LCP | Before CLS | Before TBT | After LCP | After CLS | After TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 753 ms | 0.002 | 19 ms | 752 ms | 0.002 | 16 ms |
| Search | 3076 ms | 0.000 | 24 ms | 3083 ms | 0.000 | 30 ms |
| Product | 3079 ms | 0.000 | 24 ms | 3075 ms | 0.000 | 22 ms |

The unused Vite template hero image and public icon sheet were removed after a usage search found no app, HTML, function or test references. A build of the removal passed. The unreferenced logo asset remains available as possible client material.

## Launch blockers

- Client-approved support email. Help has no email link while it is unset.
- Approved Privacy and Terms copy. Both pages retain draft notices and builds warn about missing client content.
- Laiba’s client additions list or confirmation that the affected pages need no additions.
- Safari coverage and the remaining physical-device and live dev checks below.

The existing CI dependency audit is advisory-only and reported high findings for React Router and Vite. Dependency triage remains separate from the frontend sweep.

## Device checks pending

- [ ] Open a Search link in a fresh phone tab and use the in-app Back arrow. It should return to Home.
- [ ] Open a Search link with `price=999-100` and check that Filters shows ₹100–₹999.
- [ ] Tap review stars, open the on-screen keyboard in the review text field, and verify the sheet remains usable. With a physical keyboard, focus a star and check arrow navigation.
- [ ] Increase the phone's text size and scroll Product and Business to the bottom. The final line should clear the contact bar.
- [ ] Search for nonsense and check the empty illustration and message.
- [ ] Repeat the applicable checks in Safari, including the keyboard and contact bar on iOS.

### G5 · Account and Messages ([#87](https://github.com/daiwangk/TIBU_V1/pull/87))

- [ ] Open the on-screen keyboard on login, signup and password reset. Check field focus, error visibility and access to the submit button.
- [ ] Open and close the keyboard in a thread. Check that the composer stays visible and an incoming reply leaves an older reading position in place.
- [ ] Use a keyboard to unsave items. Focus should move to a remaining item or to the empty-state link after the last removal.
- [ ] Check email and password autofill with a real password manager, including the new-password fields.
- [ ] On dev, complete email confirmation and exercise a password reset. Follow both email links and verify login with the updated password.

### G6 · Seller and Admin ([#88](https://github.com/daiwangk/TIBU_V1/pull/88))

- [ ] On a phone, add seller onboarding photos from both the camera and gallery. Retry a failed upload and check that Next stays disabled while the upload is running.
- [ ] On desktop dev, approve and reject test applications. Check the confirmation, rejection reason, action result and updated status.
