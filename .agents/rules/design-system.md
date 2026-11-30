---
trigger: glob
globs: src/**/*.jsx, src/**/*.css
description: Tibu visual design system — colours, type, components. Apply when writing or editing UI.
---

# Tibu design system

The palette and font choices come from `docs/DECISIONS.md` D40. D41 defines the responsive layout, type, spacing, icons and motion for the refresh. Use the tokens in `src/styles/theme.css`.

- Background: warm cream `bg-bg` (#F6F1EB) for the page and the app column. Cards and sheets `bg-surface` (#FFFDF9, warm white), radius 16–24px (`rounded-card`, `rounded-card-lg`), hairline `border-border` (#E8E0D6) or a very soft shadow. No harsh shadows.
- Primary: plum `bg-primary` (#71244F) for the logo, headings, active nav, icons, links and the primary button.
- Buttons (`ui/Button`) are pills (`rounded-full`): `primary` solid plum + white; `secondary` surface + 1px plum border + plum text; `accent` solid `sage-strong` + white (e.g. "Explore Now →"); `ghost`; `danger` outlined (surface, `error` border and text). Use the `Button` component, not hand-rolled buttons.
- Chips (`ui/Chip`): inactive `bg-mint` + `text-ink`, active `bg-primary` + white. Badges: success = mint/ink, warning = peach (`lime`)/ink, neutral = lavender/ink.
- Fields (`ui/Input`, `Select`, `Textarea`, auth `TextField`/`PasswordField`, `SearchField`): 16px text (`text-base`, so iOS doesn't zoom), `border-sage` (3.5:1 on surface), `border-error` + `text-error` message on error. `Select` has a chevron; `compact` makes it a chip-height pill for filter rows. Search inputs use `SearchField` (pill; pages keep the logic).
- Cards (`ProductCard`, `BusinessCard`): `rounded-card` (16px), `border-border`, `bg-surface`. Names stay `text-ink` (semibold); the price (`Price`, plum Nunito 800) is the strongest element. "Available today" pill on the image bottom-left; the save heart (white circle) owns the top-right.
- Section headers (`SectionHeader`): plum title, optional icon and subtitle, "See all ›". Page headers (`ui/PageHeader`): cream with blur, plum title.
- Empty / error states: icon on a soft-sage `Blob` with a coral `Spark` (EmptyState, optional `illustration`, `action.to`, `actionVariant`); error icon in `text-error` on a blush blob. Toasts are warm white with ink text; the icon carries the type (styled in `src/index.css`, no `richColors`).
- Category circles: 72px, blush / peach / mint (not lavender next to blush — they read the same).
- Colour bands: a full-width pastel block (e.g. the Home hero in `bg-blush`) ends in `ScallopEdge` in the same colour. Text sits in its own column; decor (Blob, Flower, Leaf, Spark) sits beside it, `aria-hidden`, never under text. Soft-sage cards (`bg-mint`, e.g. LocationPrompt) use ink/body text and warm-white icon circles.
- Lists: for <768px / 768–1023px / 1024–1279px / ≥1280px, products use 2/3/4/4 columns and businesses use 1/2/2/3 columns. Home rows use CSS scroll-snap below 1024px, with the next card partly visible. At 1024px they become grids. Long grids can use `content-visibility: auto` with reserved intrinsic space. Reserve image space using dimensions or an aspect ratio and prioritize only likely LCP media.
- Pastel surfaces (names kept, meanings changed in D40): blush #F2E6EA (`bg-blush`, pale pink hero tint), mint #DCDED3 (`bg-mint`, **soft sage**: chips, strips, "Available today"), lime #F6E4D8 (`bg-lime`, **soft peach** accent), lavender #F1E7EE (`bg-lavender`, **mauve tint**: hovers, info banners).
- Sage: `sage` #748E83 for decor fills and field borders (3.15:1), **never behind text**. `sage-strong` #566E63 for the accent button fill (white text, 5.5:1) and sage-coloured text on `bg`/`surface`.
- Coral `coral` #E5735F: decor strokes and the rating star only, **never text**.
- Error `error` #B3261E: field and form errors (text, border, icon). Don't use `text-primary` for errors.
- Text: strong text and names `text-ink` (#3A1631), body `text-body` (#4A4556), captions `text-muted` (#6B6574). Headings may be `text-primary` or `text-ink`.
- **Banned text pairs** (below 4.5:1): white on `sage`, `text-muted` on `mint`, `text-sage-strong` on `mint`, `text-sage-strong` on `lime`. Text on mint chips is `ink`, `body` or `primary`.
- Info banner: lavender background, solid plum circle with a white "i", dismiss X.
- Success pill: `bg-mint` with `text-ink` ("In stock", "Available today").
- Fonts (self-hosted via Fontsource, imported in `src/index.css`): Nunito 800 for headings (`font-heading`), Nunito 900 for the wordmark, Nunito Sans 400/600/700 for body (`font-body`), Caveat 600 for taglines only (`font-script`). Never Arial. Don't add a weight without importing it.
- Prices: `formatPrice()` → ₹1,250 (en-IN grouping), rendered with `Price` (plum, Nunito 800). Large on the product page.
- Icons: named Lucide imports, 16/20/24/28px with a 1.75 stroke. Label unfamiliar icon-only actions. Review all 12 category visuals in `src/lib/categoryIcons.js` without changing slugs, including CookingPot for Home Food, Spool for Crochet and Ribbon for Embroidery. Use original SVG or sized local AVIF/WebP for approved category visuals and flag placeholders.
- Save is always a **heart** (nav and cards). A bookmark appears only inside the Saved empty-state illustration.
- Decor: use sparse, original, decorative inline SVG with `aria-hidden` in illustrations. Any CSS motion uses transform or opacity and respects the motion preference. Client media and copy come from approved inputs.
- Type: 14px metadata, 16px body/inputs, 20px section headings, 28px mobile page titles and 36px desktop page titles. Spacing steps are 4/8/12/16/24/32/48px.
- Touch targets ≥ 44px, visible focus rings, `aria-label` on icon buttons, respect `prefers-reduced-motion`.
- Layout: 16px phone, 24px tablet and 32px desktop gutters. At 1024px, use a sticky header with the wordmark, search, location, bell, profile and Saved, a 1280px content cap and shared sticky offsets. BottomNav is limited to eligible routes below 1024px. Detail pages use two columns at 1024px and reserve safe-area space for mobile actions.
- Overlays: native `<dialog>`, bottom sheet below 768px and centred at 768px and above. Use CSS `@starting-style`, discrete transitions and `::backdrop` with a fully functional fallback. Keep focus return, Escape, a visible close control and a scrollable body.
- Motion: use 120/200/300ms with one easing curve, animate transform/opacity only and keep controls immediately interactive. Under reduced motion, disable movement or use opacity alone. Use native router View Transitions where supported, with a CSS-only fallback. Motion library use is conditional under D41.
- Logo: always `src/components/brand/Logo.jsx`. It renders the placeholder `Wordmark` ("TIBU", optional tagline) until the client's final logo arrives (`TODO(logo)`).
- References: `design/references/client-2026-10-17/` (mood only; they win over the mockups where they differ). Mockups: `design/mockups/` — welcome-modal, product-page, chat-compose, chat-sent, chat-empty.
