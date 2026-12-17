# Frontend performance baseline

## Final pre-UAT polish baseline

The final polish branch starts from `488b116`, the merge of PR #101. Its equivalent reviewed tree measured **221,924 bytes of initial JavaScript** and **18,029 bytes of emitted CSS**, both gzip. Use these values as the starting check and remeasure the merged base and final polish head in the same environment. Initial JavaScript must stay at or below the base measurement.

PR #101's three paired, cold mobile runs used CI's loopback mock catalog. The reviewed tree medians were Home 753 ms LCP / 0.001 CLS / 36 ms TBT, Search 3,844 ms / 0.001 / 50 ms, and Product 3,967 ms / 0.002 / 57 ms. Repeat the comparison on the final polish head. [Baseline runs](https://github.com/daiwangk/TIBU_V1/actions/runs/48366744786)

## Current mobile Lighthouse baselines after PR #95

Both baselines use the application source at `dd3e5e8`. Each value is the median of three cold mobile navigations using Lighthouse 13.6.0, simulated Slow 4G and 4× CPU slowdown.

### CI mock adapter

The Frontend performance workflow compares the PR head with its current base using the same optimized loopback mock build and seeded routes. Use these numbers as the reference for runs after the mock adapter split. The CI runner was Linux with Headless Chromium 158. [CI run](https://github.com/daiwangk/TIBU_V1/actions/runs/47531135480)

| Route | Fixture | LCP | CLS | TBT |
|---|---|---:|---:|---:|
| Home | `/` | 754 ms | 0.001 | 15 ms |
| Search | `/search?q=candle` | 3,725 ms | 0.001 | 25 ms |
| Product | `/p/aura-candles-vanilla-soy-candle` | 3,722 ms | 0.000 | 22 ms |

### Supabase dev adapter

This separate reference used a production build served on loopback, Headless Chromium 159 on Windows, and the `tibu-dev` backend. The browser allowed requests to loopback and the dev Supabase origin. Every run had successful real catalog responses. Repeat it with the same browser, network rules and fixtures for a Supabase comparison.

| Route | Fixture | LCP | CLS | TBT |
|---|---|---:|---:|---:|
| Home | `/` | 779 ms | 0.027 | 131 ms |
| Search | `/search?q=cake` | 3,348 ms | 0.000 | 90 ms |
| Product | `/p/bf2928dc-42e9-4e2b-9587-0ca5818bdf9a` | 3,575 ms | 0.340 | 189 ms |

The dev Product fixture is **Mango Cheesecake Jar**. Its CLS was approximately 0.340 in all three runs.

## Production bundle

Baseline and G0 comparison on `a0bcbcc`, with Vite 8.1.2, Node 24.11.0 and the same inert production-adapter environment on both builds. Vite's rounded display and the Node gzip byte counts use different compressors. The CI ceiling uses Node's exact bytes.

| Asset group | Vite gzip before | Vite gzip after | Exact gzip bytes after |
|---|---:|---:|---:|
| Initial JavaScript | 236.94 kB | 236.94 kB | 235,079 |
| Other JavaScript | 154.24 kB | 154.24 kB | 154,002 |
| CSS | 10.60 kB | 10.60 kB | 10,490 |

Run `npm run check:size` from the repo root. It follows the Vite manifest's static imports and counts each emitted JavaScript file once. Lower the ceiling in `scripts/check-bundle-size.mjs` whenever the same production build measures smaller. Check cold-start resource requests on Home as well. Any feature chunk automatically requested before interaction belongs in the startup comparison even when emitted via a dynamic import.

### Static imports

These are actual bundle chunks. Their generated filenames often describe only one export in the chunk. The entry itself is 111,951 bytes gzip and includes React DOM, Sentry, QueryClient, and the Home and app-shell graph.

| Imported chunk | Gzip bytes | Main contents |
|---|---:|---|
| `circle-alert` | 81,215 | Supabase client, auth, PostgREST, storage, Phoenix/realtime and service modules including seller |
| `createLucideIcon` | 19,635 | React Router, React, Lucide icon factory, and Vite/Rolldown runtime helpers |
| `dist` | 10,496 | Sonner and React DOM exports |
| `ErrorState` | 6,127 | TanStack query observers and runtime, query keys, error state UI and illustration |
| `useMutation` | 1,828 | TanStack mutation hooks and observers |
| `loginGate` | 1,093 | Pending action store and storage helpers |
| `Button` | 821 | Button, Spinner and loader icon |
| `useInfiniteQuery` | 468 | TanStack infinite query observer and hook |
| `errors` | 466 | UI error helpers and AppError |
| `react` | 404 | Zustand bindings and store runtime |
| `star` | 318 | Lucide Star icon |
| `auth` | 257 | Auth state store |

### G2 lazy-load candidates

- Remove eager seller/admin code from the shared service barrel where possible. Split route-specific adapters and queries behind the same contract. Keep cold session restoration and public catalog fetches working without an extra serial download.
- Split the login sheet and its form/validation graph by user intent. Keep the pending-action store and gate lifetime stable. The alert and login form dependencies are distinct from the global React Router and Zustand exports.
- Evaluate deferring the production Sentry module after first render. Preserve early error capture, sanitization and auth isolation before accepting a change.
- Inspect eager Home and shell imports that pull infinite queries, mutations or route-only media. Move route-only modules with their consumers. Keep React, React DOM, the query client and state used on the first view on the startup path. Report cold Home requests and direct Search/Product loads after each split.

## Throttled Lighthouse mobile runs

Record LCP, CLS and TBT as medians of three cold navigation runs per route for the PR base and head. Use the same Lighthouse/browser versions, local production-optimized guest fixtures, mobile emulation and simulated Slow 4G with 4× CPU slowdown. Disable telemetry and serve the app on localhost. Keep production gzip measurement on the Supabase adapter independently of the fixture build.

| Route | Fixture | LCP before → after | CLS before → after | TBT before → after |
|---|---|---:|---:|---:|
| Home | `/` | 751 → 752 ms | 0.001 → 0.001 | 10 → 11 ms |
| Search | `/search?q=candle` | 3,070 → 3,069 ms | 0.000 → 0.000 | 17 → 17 ms |
| Product | `/p/aura-candles-vanilla-soy-candle` | 3,066 → 3,067 ms | 0.000 → 0.000 | 13 → 14 ms |

The Frontend performance workflow runs the comparison in isolated Chromium and writes the metrics in its job summary. The fixture product uses the existing mock media placeholder, so its LCP comparison covers rendering of that fixture.

G0 measured these medians using Lighthouse 13.6.0 and Headless Chrome 158 on Linux. The run also passed 54 route/width smoke checks across all nine sizes. See the [workflow run](https://github.com/daiwangk/TIBU_V1/actions/runs/46448234365).

## G1a pre-change cold-load trace

Chrome 131 CDP traces on the production-optimized G0 mock build, with a fresh cache per navigation, a 412 × 823 mobile viewport, 150 ms request latency, 200 kB/s down and 4× CPU throttling. These are live-throttled timings. The G0 table above uses Lighthouse's simulation.

| Route | Initial entry JS response end | Route JS request start → end | LCP element | LCP | Above-fold image requests |
|---|---:|---:|---|---:|---:|
| Home | 1,639 ms | Bundled with entry | `h1#home-title`, “Find your next favourite, close to home.” | 2,380 ms | 0 |
| Search | 1,591 ms | 1,942 → 2,270 ms | Product-card paragraph, “Coffee Scent Candle” | 3,216 ms | 0 |
| Product | 1,613 ms | 1,917 → 2,224 ms | Product `h1`, “Vanilla Soy Candle” | 3,122 ms | 0 |

The Search and Product route requests started 351 and 304 ms after the entry JS response, respectively. In a matched-route-only preload probe with the same app build and mock query delay, those requests started at 217 and 219 ms. Search LCP moved from 3,216 to 2,742 ms and Product from 3,122 to 2,698 ms. Each comparison is one cold run per variant. Both LCP candidates were text; the preload improved paint without changing data, images or fonts. The trace does not isolate the remaining time into individual render and query costs.

**G2 follow-up:** test matched-route module discovery on cold Search and Product links. Keep the route split and measure both routes again alongside Home. Accept the change only if it reduces the measured cold-load wait without raising Home's initial JavaScript or deferring its first paint.

### G1a production gzip

| Asset group | Before | After | Delta |
|---|---:|---:|---:|
| Initial JavaScript | 235,079 B | 235,067 B | −12 B |
| Other JavaScript | 154,002 B | 154,622 B | +620 B |
| CSS | 10,490 B | 10,791 B | +301 B |

The native gallery and its keyboard and thumbnail logic stay with the Product route and the development gallery. Shared media, controls and category icons follow their existing consumers. G1a adds no dependencies and lowers the initial JavaScript ceiling to 235,067 B.

### G1a cold-load follow-up and zero-delay control

The original G0 Lighthouse simulation put Search 2,319 ms and Product 2,315 ms behind Home. The G1a CI comparison reproduced gaps of 2,321 and 2,317 ms. The live Chrome trace timings below use a different throttling method and are measured from navigation start.

- **Search `/search?q=candle`.** The final LCP node was the product-name `<p class="font-body text-sm font-semibold text-ink line-clamp-2 leading-snug">Lavender Jar Candle</p>` rendered by `src/components/ProductCard.jsx` on all twelve G1a runs. The earlier G0 trace selected the same element type with the text “Coffee Scent Candle”. Search starts `searchProducts` after the lazy route mounts and swaps out the loading-results skeleton when it renders the product cards. The URL initializes the search term immediately. The input debounce does not gate this direct link. Nunito Sans 600 had downloaded before the node mounted in every 150 ms run, and was ready by the LCP notification in all variants.
- **Product `/p/aura-candles-vanilla-soy-candle`.** The final LCP node was `<h1 class="font-heading font-bold text-ink text-xl leading-snug">Vanilla Soy Candle</h1>` in `src/pages/product/ProductPage.jsx` on all twelve runs. The lazy route mounts `ProductSkeleton`, runs `getProductById`, and swaps in the heading. The heading paints in fallback type. Nunito 800 arrived 283–357 ms after LCP in the 150 ms runs.
- **Home `/`.** The eager route mounts `h1#home-title`, “Find your next favourite, close to home.”, before its catalog queries start. Its LCP can paint in fallback type as well. All three fixtures made zero above-the-fold image requests.

#### Cold waterfall on the same G1a build

Six fresh browser contexts per route and delay, alternating order. Chrome 131, 412 × 823, 150 ms request latency, 200 kB/s download, 4× CPU throttling. One Vite mock build used a test-only switch for the shared timer and trace markers. The 0 ms variant kept the same asynchronous timer call. No application code carries these markers.

| Stage at the normal 150 ms mock delay | Search | Product |
|---|---:|---:|
| Entry JS response ends | 1,301 ms | 1,311 ms |
| Lazy route JS request begins → response ends | 1,562 → 1,843 ms | 1,539 → 1,822 ms |
| Last lazy JS dependency response ends | 1,985 ms | 2,126 ms |
| Shell fallback swaps to page skeleton | 2,127 ms | 2,151 ms |
| Query starts → mock timer resumes | 2,170 → 2,328 ms | 2,167 → 2,327 ms |
| Page skeleton swaps to LCP text | 2,485 ms | 2,462 ms |
| Relevant Latin font response ends | 2,366 ms | 2,924 ms |
| Final LCP | 2,553 ms | 2,584 ms |

Each timestamp is a rounded median. Calculate interval medians within each navigation rather than subtracting medians across separate rows.

| Per-navigation interval | Search, 150 → 0 ms delay | Product, 150 → 0 ms delay |
|---|---:|---:|
| Entry response end → lazy request start | 249 → 220 ms | 232 → 236 ms |
| Lazy request start → last lazy dependency response | 430 → 424 ms | 588 → 586 ms |
| Lazy dependency response → skeleton mount | 125 → 102 ms | 27 → 31 ms |
| Skeleton mount → query start | 41 → 27 ms | 17 → 8 ms |
| Query start → timer resumes | 173 → 23 ms | 160 → 20 ms |
| Timer resumes → skeleton swap and text mount | 148 → 156 ms | 146 → 169 ms |
| Text mount → LCP | 69 → 79 ms | 122 → 121 ms |

| Route | LCP at 150 ms mock delay | LCP at 0 ms mock delay | Change |
|---|---:|---:|---:|
| Home | 1,859 ms | 1,900 ms | +41 ms |
| Search | 2,553 ms | 2,360 ms | −193 ms |
| Product | 2,584 ms | 2,491 ms | −93 ms |

In the live trace runs, Search and Product were about 694 ms and 725 ms behind Home at normal delay. At 0 ms, they still trailed Home by 460 and 591 ms. The controlled timer change removed about 151 ms of measured Search wait and 140 ms of Product wait. The late route discovery and its dependency fetch remained. The post-timer interval includes local data work and query/React scheduling through the skeleton swap. The swap has no separate animation delay. Home’s timer-independent LCP moved by 41 ms between groups, illustrating why the total LCP change need not equal the measured timer change.

#### Lighthouse check against the original gap

Three cold runs per route and variant with Lighthouse 13.6.0, Chrome 158 on Windows, simulated Slow 4G and 4× CPU slowdown. The scratch runner used the English performance configuration. These are diagnostic mock runs. The CI Lighthouse table above remains the release baseline.

| Route | Simulated FCP at 150 → 0 ms | Simulated LCP at 150 → 0 ms | Observed trace LCP at 150 → 0 ms | CLS at 150 → 0 ms | TBT at 150 → 0 ms |
|---|---:|---:|---:|---:|---:|
| Home | 752 → 753 ms | 752 → 753 ms | 272 → 260 ms | 0.0271 → 0.0271 | 223 → 128 ms |
| Search | 752 → 752 ms | 3,196 → 3,122 ms | 653 → 524 ms | 0.0006 → 0.0000 | 91 → 96 ms |
| Product | 752 → 753 ms | 3,170 → 3,108 ms | 674 → 529 ms | 0.0000 → 0.0000 | 107 → 116 ms |

The simulated gap against Home was 2,444 → 2,369 ms for Search and 2,418 → 2,356 ms for Product, calculated from unrounded medians. At the normal delay, all three simulated first paints were 752 ms. The gap is therefore entirely after first contentful paint in these medians. Setting the mock timer to zero shifted the modeled gap by only about 74 ms on Search and 62 ms on Product. The zero-delay runs reproduced the same LCP nodes. The trace shows what remains on their path: late lazy module discovery, the route dependency responses, and rendering the populated UI after the query. Search’s font had already loaded before the candidate mounted in the normal-delay live traces, and Product painted before its font finished. The simulator does not assign exact milliseconds to each of these app stages. The live stage timings above and the G0 preload probe quantify them separately.

G2 owns matched-route preloading and flattening the serial dependency chain. Repeat cold Home, Search and Product runs with normal mock timing in Lighthouse simulation and on an unthrottled network. Compare observed route discovery, dependency completion, and text paint alongside modeled LCP.

#### Native gallery fallback

`src/components/ImageGallery.jsx` uses `IntersectionObserver` for active-index updates and attaches a passive viewport `scroll` listener when that API is absent. It has no `scrollend` dependency. In a 390px reduced-motion Chromium run, removing `IntersectionObserver` before app startup and scrolling the gallery directly updated the active thumbnail, including its `aria-current` state. Thumbnail and arrow-key navigation passed in the same run. Physical phone verification is still the merge gate.

## G1b native overlays

G1b shares the native modal frame across Sheet and Dialog. The document scroll lock counts open dialogs, including the nested review confirmation. Route changes close persistent overlays and unmount cleanup releases locks. Sheet geometry uses `dvh` with a visual viewport cap and scrollable content, including when an emulated keyboard shrinks only the visual viewport.

The frame uses the browser's platform close request with `closedby="closerequest"`. The browser suite exercises the same `cancel` event with `requestClose()`, and covers Escape, backdrop dismissal, focus return, nested confirmation, both route transitions and unmount, reduced motion, and removal of the starting-style or discrete-transition rules. It checks that closing an overlay preserves the URL and history index and that `useAppBack` retains its direct-link fallback. Android OS-level Back and the real mobile keyboard still need device verification.

### G1b production gzip

| Asset group | Before | After | Delta |
|---|---:|---:|---:|
| Initial JavaScript | 235,067 B | 235,067 B | 0 B |
| Other JavaScript | 154,622 B | 155,806 B | +1,184 B |
| CSS | 10,791 B | 11,088 B | +297 B |

The shared frame remains available on first open. The location picker's content is split out and loads when someone opens it. There are no dependency additions.

### G1b local Lighthouse comparison

Three simulated mobile navigations per route and build, Lighthouse 13.6.0 with Chrome 158 on Windows. The local machine showed substantial TBT variance. The Linux PR workflow runs the release comparison independently.

| Route | LCP before → after | CLS before → after | TBT before → after |
|---|---:|---:|---:|
| Home | 754 → 754 ms | 0.026 → 0.027 | 699 → 285 ms |
| Search | 3,212 → 3,300 ms | 0.000 → 0.001 | 197 → 155 ms |
| Product | 3,128 → 3,474 ms | 0.000 → 0.000 | 226 → 285 ms |

A separate three-run unthrottled Chromium probe measured Search at 812 → 708 ms and Product at 724 → 712 ms. The head requested three more JS files before these pages settled, despite the unchanged initial gzip total. The local simulated slowdown was absent in the unthrottled probe. G2 will measure the route chain under both conditions.

## G2a Search LCP follow-up

On revision `79ab645`, each Search variant had five cold Lighthouse pairs against `9ad3fe1` (#80), alternating order. The runner served all variants from one #82 mock build and removed only the specified compiled CSS.

| Variant | #80 LCP median | #82 variant LCP median | Median paired delta |
|---|---:|---:|---:|
| Unchanged #82 | 3,304 ms | 3,413 ms | +105 ms |
| Fade off | 3,441 ms | 3,414 ms | −30 ms |
| Header/sticky CSS off | 3,400 ms | 3,410 ms | +14 ms |
| Both off | 3,404 ms | 3,436 ms | +32 ms |

A second run rotated all five conditions to control for the baseline drift between groups. It measured #80 at 3,073 ms and #82 at 3,224 ms. The three CSS variants stayed within 4 ms of #82. Observed browser LCP was 582 → 592 ms. Both initial graphs made the same number of requests. The follow-up trace selected the “Coffee Scent Candle” product title in every run and showed the Nunito Sans 600 request move earlier on #82. [Paired CSS tests](https://github.com/daiwangk/TIBU_V1/actions/runs/46677677628) · [Interleaved tests](https://github.com/daiwangk/TIBU_V1/actions/runs/46679040699) · [Trace diagnostics](https://github.com/daiwangk/TIBU_V1/actions/runs/46680146784)

Applying the skip link's semibold weight only when focused moved the median font request start on #82 from 72 to 379 ms. In that run, the median simulated LCP was 3,064 ms on #80, 3,216 ms on unchanged #82 and 3,063 ms with the correction. The focused link retains its semibold style, focus ring, and target. [Skip-link isolation](https://github.com/daiwangk/TIBU_V1/actions/runs/46680764944)

The six desktop-only shell rules occupy 596 raw bytes. On the original #82 production build, extracting them would save 97 gzip bytes on the common CSS and add a 306 B gzip desktop stylesheet, costing 209 extra bytes and another request on desktop. The rules stay in the shared stylesheet.
## G2b Caveat subset

The self-hosted Caveat Semibold subset covers two fixed phrases: “Discover Homegrown Businesses around you.” and “Support local”. It replaces the 51,220 B Latin WOFF2 with an 11,992 B WOFF2. The original license is in `public/fonts/OFL-Caveat.txt`.

The initial JS ceiling remains 235,032 B gzip. The shell browser check verifies both phrases at 360px, 390px, and 1280px. It renders a test-only tagline specimen at 1280px because the shell only displays the tagline on mobile.

If either phrase changes, update the text below and the font test in `scripts/verify-shell.mjs`. Run from the repository root with the npm dependencies installed. The Python tools are only needed to regenerate the asset.

```sh
python -m pip install "fonttools==4.61.1" "brotli==1.1.0"
python -m fontTools.subset node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2 "--text=Discover Homegrown Businesses around you. Support local" "--layout-features=*" "--name-IDs=*" --name-legacy "--name-languages=*" --flavor=woff2 --output-file=src/assets/fonts/caveat-fixed-copy-600.woff2
```

### Evaluated, not shipped

Measurements use `a046410` as the 235,032 B gzip baseline. [Candidate builds and paired runs](https://github.com/daiwangk/TIBU_V1/actions/runs/46698963796)

| Candidate | Result |
|---|---|
| Seller adapter | Added 2,389 B initial JS gzip. |
| Admin adapter | Added 1,501 B initial JS gzip. |
| Both adapters | Saved 1,716 B initial JS gzip and added one startup JS request on Home, Search and Product. |
| Full login sheet split | Saved 365 B initial JS gzip. Cold tap to visible dialog rose from 17 ms to 308 ms. |
| Login body split | Saved 143 B initial JS gzip. Added a body request before the form could load. |
| Both adapters and login body | Saved 1,879 B initial JS gzip, with both request trade-offs. |
| Matched route preload | Saved 0 B initial JS gzip. Simulated median paired LCP improved by 227 ms on Search and 182 ms on Product, while unthrottled changes were 0 ms and 8 ms slower. Added 110 B and 209 B of gzip HTML. |
| Hero font preload | Saved 0 B initial JS gzip and zero requests. Added 57 B of gzip HTML with 0 ms median paired LCP gain in either mode. |
| Sentry deferral | The SDK stayed eager. The shipped saving is 0 B. |


## G3 and G4 cold Home and Search follow-up

The original #86 production graph added two requests. `Blob-DRhud_HK.js` (401 B gzip) was shared by the Home hero and error-state fallback. `Dialog-DLVCJMMA.js` (903 B gzip) was shared by sheets, including the eagerly loaded login and Home location shells. Both modules already ran on the eager path on main. Home retained its seven font requests and did not fetch the route-only StateArt illustrations.

Three repeat simulations measured Home at 753 → 902 ms and Search at 3,143 → 3,257 ms. Grouping the small eager shell UI modules reduced the initial production graph from 18 to 14 chunks and brought the Search comparison within 60 ms in two jobs.

The remaining Home difference occurred at first contentful paint. Lighthouse’s optimistic and pessimistic graphs ended on the render-blocking stylesheet. In the second trace pair its modeled end was 752 ms on main and 902 ms on #86, while the browser observed the Home headline at 106 and 101 ms. The original cold stylesheet transferred 12,772 B on main and 14,619 B on #86. The latter crossed the simulator’s 14,600 B first TCP window. Reordering the stylesheet, removing the page fade, restoring earlier Home markup and zeroing the mock delay did not recover the 150 ms. Restoring Button’s existing Tailwind utility declarations removed duplicate component rules from the shared stylesheet without a second CSS request. The production stylesheet fell from 14,445 B to 14,190 B gzip. Initial production JS is 234,565 B gzip across 14 chunks, 467 B below main. That measurement is the new CI ceiling.

[Original repeat and cold request inventory](https://github.com/daiwangk/TIBU_V1/actions/runs/46907233852) · [Search chunk comparison](https://github.com/daiwangk/TIBU_V1/actions/runs/46909306311) · [Home paint graph and forced browser states](https://github.com/daiwangk/TIBU_V1/actions/runs/46911679224)

## G7 Product repeat and startup chunk split

The repeat of the G6 Lighthouse job pinned pre-G6 `0be2878` and the G6 PR head `1763d9e`. Three simulated mobile Product runs measured 3,072 / 3,072 / 3,078 ms on pre-G6 and 3,232 / 3,226 / 3,236 ms on G6. Median LCP moved from 3,072 to 3,232 ms. The browser's observed loopback median moved from 608 to 594 ms, with “Vanilla Soy Candle” as the LCP element on both builds. [Three-run repeat](https://github.com/daiwangk/TIBU_V1/actions/runs/47166836947/attempts/2).

The pre-G6 manifest grouped `src/services/errors.js` and `src/lib/errors.js` in one 466 B gzip file. G6 split them into separate 131 B and 423 B files, both imported by the entry. The application query provider eagerly imports both error helpers, and the services and geo code also need the service error type. The new `keys` filename describes the startup query-runtime chunk that replaced the previous `ErrorState` chunk when the ErrorState UI moved out of startup. Product's shared stylesheet transferred 14,447 B before G6 and 14,491 B after it, below the 14,600 B first window in both builds.

The G7 Vite group keeps the two eager error helpers in `client-errors` (466 B gzip). Role recovery and static page content remain lazy. Production initial JS is 234,210 B gzip across 14 chunks, compared with 234,284 B across 15 on G6.
