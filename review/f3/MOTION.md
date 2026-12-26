# F3.2 motion decisions

Open Motion Lab from the preview toolbar. Study numbers match the original 26 experiments. Status is a recommendation for future production review. F3.2 ships none of this to customers.

All times are milliseconds using D41 UI easing cubic-bezier(.2,0,0,1) unless stated. A new action supersedes an in-flight transition. Reduced motion uses the final state immediately. No animation owns a navigation, focus, network or submission deadline. Cost estimates describe the rendering work to test, not benchmark results.

| Study | Screen / component and trigger | Time | Accessible alternative | Cost | Recommendation | Phase | F3.2 preview |
|---|---|---:|---|---|---|---|---|
| 1 Toggle squash | Seller availability switch on change | 120 | Checked state and label | Low transform | Selective | F5 | Seller switch |
| 2 Hold to confirm | Profile deletion study on press | 300 feedback only | Existing confirmation dialog and keyboard | Timer, extra input friction | Experimental | F4 lab | Lab only |
| 3 Magnetic buttons | Desktop hero pointer proximity | 120 | Static focused CTA | Pointer work | Experimental | Lab | Lab only |
| 4 Tab guide | Shop tab selection | 200 | ARIA tabs, arrow keys | One transform | Production | F3D | Shop + results |
| 5 Skeleton handoff | Catalog data resolves | 120 | Busy state and instant content | Low opacity, reserve dimensions | Production | F3A | Loading → Populated |
| 6 Progress | Photo upload byte updates | 120 | Native progress or indeterminate status | Low transform | Selective | F5 | Enquiry pending, indeterminate only |
| 7 Origin menu | Open filter sheet | 200 | Modal focus, Escape, restore | Low transform | Production | F2/F3B | Sheets |
| 8 Expand search | Activate Home search | 200 | Direct input focus | Low transform | Production | F2 | Home → Search |
| 9 Tilt | Desktop card pointer velocity | 120 | Static card | Per-frame tracking | Experimental | Lab | Lab only |
| 10 Liquid heart | Save listing | 200 | Pressed state, undo and status | Low scale without filters | Selective | F3A | Save + unsave |
| 11 Pulse | Enquiry acknowledged | 200 once | Success text | Low transform | Selective | F3C | Lab only |
| 12 Explain inline | Unavailable contact action | 120 | Associated help text | Low opacity | Production | F3C | Enquiry failure, retained draft |
| 13 Crossfade icons | Gallery control state | 120 | Updated accessible name | Low opacity, no blur | Selective | F3C | Lab only |
| 14 Mask reveal | Editorial photo loads | 200 | Immediate image | Mask paints, opacity fallback | Experimental | Lab | Lab only |
| 15 Stage focus | Filter opens | 200 visuals | Immediate keyboard focus | Low opacity | Production | F3B | Search and sheets |
| 16 Theme wipe | Review palette switch | 300 | Instant theme change | Full viewport paint | Experimental | Lab | Lab only |
| 17 Odometer | Filtered result count changes | 200 | Announce final count once | Extra glyph layers | Selective | F3B | Filter totals |
| 18 Decode | Brand study activation | 300 | Static text | Repeated text updates | Experimental | Lab | Lab only |
| 19 Drag lift | Seller reorders photos | 120 | Move buttons and position | Pointer tracking | Selective | F5 | Lab only |
| 20 Avatar fan | Nearby seller illustration | 200 | Accessible list | Several transforms | Experimental | Lab | Lab only |
| 21 Toast stack | Save result or error | 200 | Live region and persistent action | Bounded transforms | Production | F1/F2 | Two independent undo notices |
| 22 Swipe actions | Saved row reveal | 200 | Explicit action button | Axis detection | Selective | F4 | Saved swipe left or heart |
| 23 Check draw | Enquiry success | 200 | Status text, static check | Use opacity in production | Selective | F3C | Success toast, two transforms |
| 24 Carousel depth | Product gallery swipe | 200 | Arrows, thumbnails, snap | Limit to visible slides | Selective | F3C | Product gallery |
| 25 Delete collapse | Unsave acknowledged | 200 | Restore focus, Undo | Layout risk, use transform | Selective | F4 | Immediate removal + remaining cards reposition |
| 26 ASCII | User starts brand demo | 300 cycle | Skip, static logo | Repeated text work | Experimental | Lab | Lab only |

### Walking through F3.2 offline

- Compare → Compare all 10 client screens → choose the ten numbered originals together. The browser keeps these in memory. First visit uses CSS windows onto the photo regions in the supplied phone mockups 02–04. Reload to return to fixture photography. The right-hand comparison images remain the independent fixture renders.
- First visit → Present → activate the logo, swipe or use Next. Home → search → filter → open a card, change the gallery image and return. Try the heart and Saved → swipe left → Undo. The heart is also a direct removal control.
- Storefront → Products / Videos / Reviews. Scroll the shop and switch tabs. Video tiles are silent motion studies using still photos, with optional local video selected in Preview options. No video feed or view counters.
- Outside Present mode, open a contact sheet and use the offline enquiry preview to exercise pending, recovery and success. No message leaves the device. Use preview options to switch between loading and populated states and repeat with reduced motion.
