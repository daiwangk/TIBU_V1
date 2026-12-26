# TIBU interaction decisions

F3.4 keeps the F3.3 decisions intact. Only 09, 27, 29 and 35 are under review.
Compare Mobile-3.3.webm with Mobile-3.4.webm in the same order. For manual testing,
press and drag off a card, tap a second product, go Back mid-transition, rotate,
cycle the gallery, then scroll Search in both directions with a query and filter.
Confirm on iPhone Safari and Android Chrome before approving the touch feel.

Recommendations for review only. The [original ledger](../f3/MOTION.md) remains the F3.2 record. A recommendation confers no production approval. All changes live in the isolated review.

| # | Study | Decision | Where to try it | Interaction, cost and fallback |
|---:|---|---|---|---|
| 1 | Soft toggle | Adopt | Seller preview and switch comparison | Single-thumb selector fixed. Native switch state changes immediately. Animate the thumb only. |
| 2 | Hold to confirm | Exclude | Lab | Extra wait for a frequent action and difficult with limited dexterity. Keep explicit confirmation. |
| 3 | Magnetic buttons | Exclude | Lab | Moving targets add pointer work. Keep the hit area stationary. |
| 4 | Tab guide | Adopt | Results and shop | Move one indicator. Preserve arrow keys and selected state. |
| 5 | Skeleton handoff | Adopt | Loading state | Keep the final image box reserved. No minimum skeleton duration. |
| 6 | Button to progress | Adopt | Photo checks and enquiry draft | Count decoded files only. Allow immediate success and retry. No invented percent. |
| 7 | Origin menu | Adopt | Filter and action sheets | Use a small translation. Escape and focus restoration take priority. |
| 8 | Expandable search | Adopt | Home to Search | Focus immediately. Let the visual transition finish independently. |
| 9 | Card lift | Adopt | Listing press | Touch and mouse share a stable target. No pointer velocity listener or touch interception. |
| 10 | Liquid heart | Adopt | Save, remove, Undo | Two counter-translated layers reveal the fill. Require a successful write before the receipt. Preserve pressed state and retry. |
| 11 | Success ripple | Refine | Confirmation and receipts | One restrained ring on a successful operation. Avoid stacking it on every informational toast. |
| 12 | Inline explanation | Adopt | Enquiry failure | Keep the typed message available. Announce the recovery action. |
| 13 | Blurred icon swap | Exclude | Lab | Avoid blur and use clear static labels. |
| 14 | Masked reveal | Exclude | Lab | Avoid extra paint and delayed photography. |
| 15 | Staged focus | Adopt | Search and sheets | Never defer keyboard focus to an animation event. |
| 16 | Circular wipe | Exclude | Lab | A full-screen paint is expensive and unnecessary for a theme change. |
| 17 | Rolling numbers | Adopt | Filters | Announce only the resulting count. |
| 18 | Text decode | Exclude | Lab | Repeated replacements obscure the message. |
| 19 | Drag lift | Refine | Seller lab | Consider in F5 only with Move buttons, cancellation and position announcements. |
| 20 | Avatar fan | Exclude | Lab | Static seller identity remains easier to scan. |
| 21 | Toast stack | Adopt | Two independent undo notices | Keep outcomes reachable and announced. Cancel obsolete actions. |
| 22 | Swipe actions | Adopt | Saved list | Horizontal intent required. Retain heart and Undo for keyboard use. |
| 23 | Check draw | Adopt | Save and enquiry receipt | Keep the success text and static check in reduced mode. |
| 24 | Carousel depth | Adopt | Gallery | Limit to active media. Preserve arrow keys and buttons. |
| 25 | Delete collapse | Refine | Saved preview | Confirm removal, restore focus and support Undo before considering F4. |
| 26 | Signature path | Adopt | First visit only | Retire ASCII from the customer journey. Use the original mark and a quiet path accent, never a startup gate. |
| 27 | Shared image | Adopt | Results to detail and back | Use the visible card rectangle and destination photograph. Skip animation if geometry is missing. |
| 28 | Save to dock | Refine | Visible Saved destination | One short flight on a new save. Suppress for unsave, hidden targets and reduced motion. |
| 29 | Gallery tones | Refine | Photo viewer | Sample local media into a tiny canvas. Keep controls on solid surfaces and fallback when sampling is unavailable. |
| 30 | Elastic selection | Adopt | Category rail | Only the active artwork settles. Selection and rail scroll remain immediate. |
| 31 | Pull to refresh | Refine | Dedicated touch handle only | Recheck decoded local media. Keep a button alternative. Avoid conflicts with native page refresh. |
| 32 | Contextual contact | Adopt | Product and store | Preserve all contact actions and safe areas. Do not hide them while scrolling. |
| 33 | Pinch to zoom | Adopt | Full photo viewer | Limit touch capture to the enlarged image. Provide explicit controls and keyboard panning. Verify with real fingers and screen readers. |
| 34 | Filter to chip | Adopt | Filters to selected control | Preserve active values, focus and scroll. Use a single transform without an overlay. |
| 35 | Compact search | Adopt | Sticky header | Keep text input and focus available. Use a threshold instead of per-frame layout queries. |
| 36 | Enquiry receipt | Adopt | Offline enquiry | Exercise success and failure locally. Never infer seller delivery. Production must wait for the existing service result. |
| 37 | Matched image loading | Refine | Photo decode | Sample only readable decoded images. A true pre-download colour requires cached metadata. Fall back to the existing neutral surface. |
| 38 | Haptics | Refine | Opt-in preview | Feature detect Vibration API, request once after user input, respect quiet mode. Device or browser may suppress vibration. No feedback depends on it. |

## Investigation

The legacy toggle expected an extra nested span. The original progress demo decodes local photographs, so cached work can complete before a browser paint. The old tilt explicitly ignored non-mouse pointers. The original heart changed the fill attribute immediately. The pulse scaled label text on click. The ASCII study required manual launch. These are source findings, not a diagnosis of an individual device. Quiet mode also suppresses motion.

## Review

Open Tibu-F3.4.html. Choose a study, speed and replay. The system reduction setting wins. Try both columns independently. Explore marketplace opens the unchanged design. Select First visit for branding, Seller for availability, Search for filters and Save, then a card for gallery, contact and return. No real enquiries are sent. The original lab and controls remain available for historical comparison. No new dependencies. No app entry imports.
