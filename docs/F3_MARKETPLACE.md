# F3 marketplace interaction ledger

The [approved F3.2 matrix](https://github.com/daiwangk/TIBU_V1/blob/c8755e2dae1e5a7d4c557d47aa0408c653757003/review/f3/MOTION.md) records 15 preview studies and 11 laboratory studies. The final column records the narrower scope of this PR. The original timings are design targets in milliseconds. Actual UI follows D41 tokens and reduced-motion preferences.

| Study | Screen / component and trigger | Time | Accessible alternative | Cost | Recommendation | Phase | F3.2 preview | Application |
|---|---|---:|---|---|---|---|---| --- |
| 1 Toggle squash | Seller availability switch on change | 120 | Checked state and label | Low transform | Selective | F5 | Seller switch | F5 only |
| 2 Hold to confirm | Profile deletion study on press | 300 feedback only | Existing confirmation dialog and keyboard | Timer, extra input friction | Experimental | F4 lab | Lab only | Lab |
| 3 Magnetic buttons | Desktop hero pointer proximity | 120 | Static focused CTA | Pointer work | Experimental | Lab | Lab only | Lab |
| 4 Tab guide | Shop tab selection | 200 | ARIA tabs, arrow keys | One transform | Production | F3D | Shop + results | Result pills and shop underline |
| 5 Skeleton handoff | Catalog data resolves | 120 | Busy state and instant content | Low opacity, reserve dimensions | Production | F3A | Loading → Populated | Reserved skeletons and card handoff |
| 6 Progress | Photo upload byte updates | 120 | Native progress or indeterminate status | Low transform | Selective | F5 | Enquiry pending, indeterminate only | F1 pending buttons, no invented percent |
| 7 Origin menu | Open filter sheet | 200 | Modal focus, Escape, restore | Low transform | Production | F2/F3B | Sheets | F2 sheet/dialog placement |
| 8 Expand search | Activate Home search | 200 | Direct input focus | Low transform | Production | F2 | Home → Search | F2 header and Search input |
| 9 Tilt | Desktop card pointer velocity | 120 | Static card | Per-frame tracking | Experimental | Lab | Lab only | Lab |
| 10 Liquid heart | Save listing | 200 | Pressed state, undo and status | Low scale without filters | Selective | F3A | Save + unsave | Heart press and release |
| 11 Pulse | Enquiry acknowledged | 200 once | Success text | Low transform | Selective | F3C | Lab only | Lab |
| 12 Explain inline | Unavailable contact action | 120 | Associated help text | Low opacity | Production | F3C | Enquiry failure, retained draft | Enquiry recovery with draft, error retry |
| 13 Crossfade icons | Gallery control state | 120 | Updated accessible name | Low opacity, no blur | Selective | F3C | Lab only | Lab |
| 14 Mask reveal | Editorial photo loads | 200 | Immediate image | Mask paints, opacity fallback | Experimental | Lab | Lab only | Lab |
| 15 Stage focus | Filter opens | 200 visuals | Immediate keyboard focus | Low opacity | Production | F3B | Search and sheets | Keyboard focus precedes animation |
| 16 Theme wipe | Review palette switch | 300 | Instant theme change | Full viewport paint | Experimental | Lab | Lab only | Lab |
| 17 Odometer | Filtered result count changes | 200 | Announce final count once | Extra glyph layers | Selective | F3B | Filter totals | Result count rolls as a unit |
| 18 Decode | Brand study activation | 300 | Static text | Repeated text updates | Experimental | Lab | Lab only | Lab |
| 19 Drag lift | Seller reorders photos | 120 | Move buttons and position | Pointer tracking | Selective | F5 | Lab only | Lab |
| 20 Avatar fan | Nearby seller illustration | 200 | Accessible list | Several transforms | Experimental | Lab | Lab only | Lab |
| 21 Toast stack | Save result or error | 200 | Live region and persistent action | Bounded transforms | Production | F1/F2 | Two independent undo notices | Sonner outcomes |
| 22 Swipe actions | Saved row reveal | 200 | Explicit action button | Axis detection | Selective | F4 | Saved swipe left or heart | Search, Category and shop grids only |
| 23 Check draw | Enquiry success | 200 | Status text, static check | Use opacity in production | Selective | F3C | Success toast, two transforms | Save receipt |
| 24 Carousel depth | Product gallery swipe | 200 | Arrows, thumbnails, snap | Limit to visible slides | Selective | F3C | Product gallery | Product gallery |
| 25 Delete collapse | Unsave acknowledged | 200 | Restore focus, Undo | Layout risk, use transform | Selective | F4 | Immediate removal + remaining cards reposition | F4 only, browsing results stay put |
| 26 ASCII | User starts brand demo | 300 cycle | Skip, static logo | Repeated text work | Experimental | Lab | Lab only | Lab |


## Production boundaries

- F2 still owns navigation transitions, Back, scroll history and focus. No animation delays a route or a write.
- On touch devices swipe left on a saved result or activate the same heart. Undo appears after a confirmed removal in the grid. An unsaved search result still matches the query. The Saved collection and seller switch remain in their future phases.
- A matching link to the store keeps its search in `find`. Filtering uses only products supplied in the shop detail. Statistics count listed products, reviews and products marked available today. There is no invented audience or engagement total.
- Category artwork fills missing photography. Distance presets require a known origin. Today means the listing flag, with no promise of delivery. Videos use existing seller embeds. The offline viewer cannot stream third-party media.
- The app keeps its actual login gates, reporting and consolidated contact dock. Review data is isolated to test and preview builds. Splash, onboarding, theme switching and prototype controls stay outside this change.

## Review and rollback

Extract the marketplace artifact. Open Tibu-F3.html for the hash-routed mock build or Compare.html for paired captures at 390 and 1440 px. Tibu-F3.webm records the app journey. Fixture inventories and seller media differ between the two builds. Test sign-in, messaging, reporting and external video playback separately with authorized accounts.

Before integration close PR #119 to discard the group. After integration revert its squash commit (or revert the merge with mainline parent 1) on a new review branch. Restore the matching baseline budget with that revert and rerun check, check:size and performance CI. No data reversal or configuration change is involved.
