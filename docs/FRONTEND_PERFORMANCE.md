# Frontend performance baseline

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
