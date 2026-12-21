import { mkdir, mkdtemp, readFile, rm, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [toolsDirectory, baseDirectory, headDirectory] = process.argv.slice(2);
if (!toolsDirectory || !baseDirectory || !headDirectory) {
  throw new Error('Provide the audit-tool, base checkout and head checkout directories.');
}

const resolveTools = createRequire(resolve(toolsDirectory, 'package.json'));
const lighthouseEntry = resolveTools.resolve('lighthouse');
const { default: lighthouse } = await import(pathToFileURL(lighthouseEntry));
const { launch } = await import(pathToFileURL(createRequire(lighthouseEntry).resolve('chrome-launcher')));
const { connect } = await import(pathToFileURL(createRequire(lighthouseEntry).resolve('puppeteer-core')));
const routes = [
  ['Home', '/'],
  ['Search', '/search?q=candle'],
  ['Category', '/category/handmade'],
  ['Product', '/p/aura-candles-vanilla-soy-candle'],
];
const metricIds = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'];
const contentTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

async function buildFixture(root, outDir) {
  process.env.VITE_FEATURES_GRIEVANCE = 'true';
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  await build({
    root: resolve(root),
    envDir: false,
    logLevel: 'error',
    define: {
      'import.meta.env.PROD': 'false',
      'import.meta.env.VITE_DATA_SOURCE': '"mock"',
      'import.meta.env.VITE_FEATURES_GRIEVANCE': '"true"',
      'import.meta.env.VITE_SENTRY_DSN': '""',
    },
    build: { outDir },
  });
}

function staticServer(directory) {
  const cache = new Map();
  return createServer(async (req, res) => {
    const filename = new URL(req.url, 'http://127.0.0.1').pathname;
    const file = resolve(directory, '.' + (extname(filename) ? filename : '/index.html'));
    if (!file.startsWith(directory + sep)) {
      res.writeHead(404).end();
      return;
    }
    try {
      if (!cache.has(file)) {
        const raw = await readFile(file);
        const zipped = ['.html', '.js', '.css', '.svg'].includes(extname(file)) ? gzipSync(raw) : null;
        cache.set(file, { raw, zipped });
      }
      const { raw, zipped } = cache.get(file);
      res.setHeader('content-type', contentTypes[extname(file)] ?? 'application/octet-stream');
      if (zipped && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
        res.setHeader('content-encoding', 'gzip');
        res.end(zipped);
      } else {
        res.end(raw);
      }
    } catch {
      res.writeHead(404).end();
    }
  });
}

function listen(server) {
  return new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
}

async function navigate(server, chrome, route, throttlingMethod) {
  const url = `http://127.0.0.1:${server.address().port}${route}`;
  const { lhr } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ['performance'],
    throttlingMethod,
    blockedUrlPatterns: ['https://*'],
    logLevel: 'error',
  });
  if (lhr.runtimeError) throw new Error(`${route}: ${lhr.runtimeError.message}`);
  const data = metricIds.map((id) => lhr.audits[id]?.numericValue);
  if (data.some((value) => !Number.isFinite(value))) throw new Error(`Missing Lighthouse metrics for ${route}.`);
  const requests = (lhr.audits['network-requests']?.details?.items ?? [])
    .filter((item) => item.url.startsWith(new URL(url).origin))
    .map((item) => ({
      file: new URL(item.url).pathname,
      bytes: item.transferSize,
      start: Math.round(item.networkRequestTime),
      end: Math.round(item.networkEndTime),
    }));
  const observedLcp = lhr.audits.metrics?.details?.items?.[0]?.observedLargestContentfulPaint;
  const fcp = lhr.audits['first-contentful-paint'].numericValue;
  const lcpNode = lhr.audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'node');
  return { data, requests, observedLcp, fcp, lcpNode: lcpNode?.nodeLabel, blocking: lhr.audits['render-blocking-insight']?.details?.items, chains: lhr.audits['network-dependency-tree-insight']?.details?.items };
}


const scratch = await mkdtemp(join(tmpdir(), 'tibu-lcp-diagnostics-'));
const variants = { main: {}, draft: {}, 'stable-title': {
  'src/pages/category/CategoryPage.jsx': () => "import StateArt from '../../components/decor/StateArt';\nimport { useId } from 'react';\nimport { parsePriceRange } from '../../lib/priceRange';\nimport useRouteTitle from '../../layouts/useRouteTitle';\nimport { useParams, useSearchParams, useNavigate } from 'react-router-dom';\nimport { useCategory, useCategories } from '../../queries/catalog';\nimport PageHeader from '../../components/ui/PageHeader';\nimport LocationChip from '../../components/LocationChip';\nimport { useSearchOrigin } from '../../stores/location';\nimport EmptyState from '../../components/ui/EmptyState';\nimport ErrorState from '../../components/ui/ErrorState';\nimport CategoryArt from '../../components/CategoryArt';\nimport { taglines } from './taglines';\nimport CategorySkeleton from './CategorySkeleton';\nimport CategoryFilters from './CategoryFilters';\nimport ProductGrid from './ProductGrid';\nimport BusinessList from './BusinessList';\nimport MarketplaceStyles from '../../components/MarketplaceStyles';\n\n/** Valid sort values per tab. Anything outside this set is dropped on tab change. */\nconst PRODUCT_SORT_VALUES = new Set(['distance', 'newest', 'price_asc', 'price_desc']);\nconst BUSINESS_SORT_VALUES = new Set(['distance', 'newest', 'rating']);\n/**\n * Category hub page — /category/:slug\n *\n * URL params:\n *   ?sub=   — sub-category chip selection\n *   ?tab=   — 'products' | 'businesses' (default 'products')\n *   ?sort=  — sort value; omitted = hook default (distance-if-near else newest)\n *   ?today= — '1' = availableToday: true\n *   ?price= — inclusive bounds as min-max or legacy preset aliases (products only)\n */\nexport default function CategoryPage() {\n  const { slug } = useParams();\n  const tagline = Object.hasOwn(taglines, slug) && taglines[slug];\n  const [searchParams, setSearchParams] = useSearchParams();\n  const navigate = useNavigate();\n  const tabsId = useId();\n\n  // URL param reads\n  const subParam = searchParams.get('sub') || null;\n  const tab = searchParams.get('tab') === 'businesses' ? 'businesses' : 'products';\n  const rawSort = searchParams.get('sort') || '';\n  const today = searchParams.get('today') === '1';\n  const rawPrice = searchParams.get('price') || '';\n  const origin = useSearchOrigin();\n\n  // Category data\n  const {\n    data: category,\n    isPending: catPending,\n    isError: catError,\n    refetch: catRefetch,\n  } = useCategory(slug);\n  useRouteTitle(category?.name);\n\n  // All categories — to find children of this category\n  const { data: allCategories, isPending: categoriesPending } = useCategories();\n\n  // Children of this category\n  const children = (allCategories ?? []).filter((c) => c.parentSlug === slug);\n\n  // Ignore URL values the page can't honour (unknown sub-category, sort from the other tab,\n  // Nearest without a location, unknown price band) instead of sending them to the API.\n  const sub = subParam && (allCategories === undefined || children.some((c) => c.slug === subParam)) ? subParam : null;\n  const validSorts = tab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;\n  const sortParam = validSorts.has(rawSort) && !(rawSort === 'distance' && !origin) ? rawSort : '';\n  const priceValue = rawPrice === 'u500' ? '0-500' : rawPrice === 'a1000' ? '1000-' : rawPrice;\n  const { price: priceParam = '', minPrice, maxPrice } = parsePriceRange(tab === 'products' ? priceValue : '');\n\n  // ── URL param setters (all replace: true) ──\n\n  function setParam(key, value) {\n    setSearchParams(\n      (prev) => {\n        const next = new URLSearchParams(prev);\n        if (value == null || value === '') {\n          next.delete(key);\n        } else {\n          next.set(key, value);\n        }\n        return next;\n      },\n      { replace: true }\n    );\n  }\n\n  function handleTabChange(newTab) {\n    setSearchParams(\n      (prev) => {\n        const next = new URLSearchParams(prev);\n        if (newTab === 'products') {\n          next.delete('tab');\n        } else {\n          next.set('tab', newTab);\n        }\n        // Drop sort if not valid for new tab\n        const validSorts = newTab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;\n        const currentSort = next.get('sort');\n        if (currentSort && !validSorts.has(currentSort)) {\n          next.delete('sort');\n        }\n        // Price is products-only; clean up when switching to businesses\n        if (newTab === 'businesses') {\n          next.delete('price');\n        }\n        return next;\n      },\n      { replace: true }\n    );\n  }\n\n  function handleSubChange(newSub) {\n    setParam('sub', newSub);\n  }\n\n  function handleSortChange(newSort) {\n    setParam('sort', newSort);\n  }\n\n  function handleTodayChange(v) {\n    setParam('today', v ? '1' : null);\n  }\n\n  function handlePriceChange(v) {\n    setParam('price', v || null);\n  }\n\n  // ── Loading state ──\n  if (catPending || (category && categoriesPending)) {\n    return (\n      <main className=\"flex min-w-0 w-full flex-col\" aria-busy=\"true\">\n        <MarketplaceStyles />\n        <h1 className=\"sr-only\">Loading category</h1>\n        <div className=\"h-14 bg-surface border-b border-border animate-pulse\" aria-hidden=\"true\" />\n        {tagline && (\n          <section key=\"category-banner\" aria-hidden=\"true\" className=\"category-banner\" data-tint={slug}>\n            <div key=\"banner-copy\">\n              <h1 className=\"category-banner-title\">{slug.charAt(0).toUpperCase() + slug.slice(1)}</h1>\n              <p className=\"category-banner-tagline\">{tagline}</p>\n            </div>\n          </section>\n        )}\n        <CategorySkeleton tab={tab} />\n      </main>\n    );\n  }\n\n  // ── Error fetching category ──\n  if (catError) {\n    return (\n      <main>\n        <h1 className=\"sr-only\">Category</h1>\n        <ErrorState\n          illustration={<StateArt kind=\"error\" />} message=\"We couldn't load this category.\"\n          onRetry={() => catRefetch()}\n          className=\"mt-16\"\n        />\n      </main>\n    );\n  }\n\n  // ── Not found (null returned by getCategory) ──\n  if (category == null) {\n    return (\n      <main>\n        <EmptyState\n          heading=\"h1\"\n          illustration={<StateArt kind=\"missing\" />}\n          title=\"Category not found\"\n          text=\"This category doesn't exist or may have moved.\"\n          action={{ label: 'Go Home', onClick: () => navigate('/') }}\n          className=\"mt-16\"\n        />\n      </main>\n    );\n  }\n\n  // ── Effective category slug for search ──\n  // When sub is selected, search by sub; otherwise search by parent slug\n  // (CONTRACT §2: \"Filtering by a parent slug includes its children\")\n  const effectiveCategory = sub ?? slug;\n\n  // ── Build search params ──\n  /** @type {import('../../services/contract').SearchParams} */\n  const searchBase = {\n    category: effectiveCategory,\n    availableToday: today ? true : false,\n    ...(sortParam ? { sort: sortParam } : {}),\n  };\n\n  const productParams = {\n    ...searchBase,\n    ...(minPrice !== undefined ? { minPrice } : {}),\n    ...(maxPrice !== undefined ? { maxPrice } : {}),\n  };\n\n  const businessParams = { ...searchBase };\n\n  return (\n    <main className=\"marketplace-category flex min-w-0 w-full flex-col pb-4\">\n      <MarketplaceStyles />\n      <PageHeader title={tagline ? 'Shop by category' : category.name} titleAs={tagline ? 'p' : 'h1'} fallbackTo=\"/\" actions={<LocationChip />} />\n      {tagline && (\n        <section key=\"category-banner\" className=\"category-banner\" data-tint={slug}>\n          <CategoryArt slug={slug} />\n          <div key=\"banner-copy\">\n            <h1 className=\"category-banner-title\">{category.name}</h1>\n            <p className=\"category-banner-tagline\">{tagline}</p>\n          </div>\n        </section>\n      )}\n\n      <CategoryFilters\n        tabsId={tabsId}\n        tab={tab}\n        onTabChange={handleTabChange}\n        children={children}\n        sub={sub}\n        onSubChange={handleSubChange}\n        sort={sortParam}\n        onSortChange={handleSortChange}\n        today={today}\n        onTodayChange={handleTodayChange}\n        price={priceParam}\n        onPriceChange={handlePriceChange}\n      />\n\n      <div className=\"marketplace-results mt-4\" role=\"tabpanel\" id={`${tabsId}-panel-${tab}`} aria-labelledby={`${tabsId}-tab-${tab}`} tabIndex={0}>\n        {tab === 'products' ? (\n          <ProductGrid params={productParams} />\n        ) : (\n          <BusinessList params={businessParams} />\n        )}\n      </div>\n    </main>\n  );\n}\n",
}, 'stable-title-font': {
  'src/pages/category/CategoryPage.jsx': () => "import StateArt from '../../components/decor/StateArt';\nimport { useId } from 'react';\nimport { parsePriceRange } from '../../lib/priceRange';\nimport useRouteTitle from '../../layouts/useRouteTitle';\nimport { useParams, useSearchParams, useNavigate } from 'react-router-dom';\nimport { useCategory, useCategories } from '../../queries/catalog';\nimport PageHeader from '../../components/ui/PageHeader';\nimport LocationChip from '../../components/LocationChip';\nimport { useSearchOrigin } from '../../stores/location';\nimport EmptyState from '../../components/ui/EmptyState';\nimport ErrorState from '../../components/ui/ErrorState';\nimport CategoryArt from '../../components/CategoryArt';\nimport { taglines } from './taglines';\nimport CategorySkeleton from './CategorySkeleton';\nimport CategoryFilters from './CategoryFilters';\nimport ProductGrid from './ProductGrid';\nimport BusinessList from './BusinessList';\nimport MarketplaceStyles from '../../components/MarketplaceStyles';\n\n/** Valid sort values per tab. Anything outside this set is dropped on tab change. */\nconst PRODUCT_SORT_VALUES = new Set(['distance', 'newest', 'price_asc', 'price_desc']);\nconst BUSINESS_SORT_VALUES = new Set(['distance', 'newest', 'rating']);\n/**\n * Category hub page — /category/:slug\n *\n * URL params:\n *   ?sub=   — sub-category chip selection\n *   ?tab=   — 'products' | 'businesses' (default 'products')\n *   ?sort=  — sort value; omitted = hook default (distance-if-near else newest)\n *   ?today= — '1' = availableToday: true\n *   ?price= — inclusive bounds as min-max or legacy preset aliases (products only)\n */\nexport default function CategoryPage() {\n  const { slug } = useParams();\n  const tagline = Object.hasOwn(taglines, slug) && taglines[slug];\n  const [searchParams, setSearchParams] = useSearchParams();\n  const navigate = useNavigate();\n  const tabsId = useId();\n\n  // URL param reads\n  const subParam = searchParams.get('sub') || null;\n  const tab = searchParams.get('tab') === 'businesses' ? 'businesses' : 'products';\n  const rawSort = searchParams.get('sort') || '';\n  const today = searchParams.get('today') === '1';\n  const rawPrice = searchParams.get('price') || '';\n  const origin = useSearchOrigin();\n\n  // Category data\n  const {\n    data: category,\n    isPending: catPending,\n    isError: catError,\n    refetch: catRefetch,\n  } = useCategory(slug);\n  useRouteTitle(category?.name);\n\n  // All categories — to find children of this category\n  const { data: allCategories, isPending: categoriesPending } = useCategories();\n\n  // Children of this category\n  const children = (allCategories ?? []).filter((c) => c.parentSlug === slug);\n\n  // Ignore URL values the page can't honour (unknown sub-category, sort from the other tab,\n  // Nearest without a location, unknown price band) instead of sending them to the API.\n  const sub = subParam && (allCategories === undefined || children.some((c) => c.slug === subParam)) ? subParam : null;\n  const validSorts = tab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;\n  const sortParam = validSorts.has(rawSort) && !(rawSort === 'distance' && !origin) ? rawSort : '';\n  const priceValue = rawPrice === 'u500' ? '0-500' : rawPrice === 'a1000' ? '1000-' : rawPrice;\n  const { price: priceParam = '', minPrice, maxPrice } = parsePriceRange(tab === 'products' ? priceValue : '');\n\n  // ── URL param setters (all replace: true) ──\n\n  function setParam(key, value) {\n    setSearchParams(\n      (prev) => {\n        const next = new URLSearchParams(prev);\n        if (value == null || value === '') {\n          next.delete(key);\n        } else {\n          next.set(key, value);\n        }\n        return next;\n      },\n      { replace: true }\n    );\n  }\n\n  function handleTabChange(newTab) {\n    setSearchParams(\n      (prev) => {\n        const next = new URLSearchParams(prev);\n        if (newTab === 'products') {\n          next.delete('tab');\n        } else {\n          next.set('tab', newTab);\n        }\n        // Drop sort if not valid for new tab\n        const validSorts = newTab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;\n        const currentSort = next.get('sort');\n        if (currentSort && !validSorts.has(currentSort)) {\n          next.delete('sort');\n        }\n        // Price is products-only; clean up when switching to businesses\n        if (newTab === 'businesses') {\n          next.delete('price');\n        }\n        return next;\n      },\n      { replace: true }\n    );\n  }\n\n  function handleSubChange(newSub) {\n    setParam('sub', newSub);\n  }\n\n  function handleSortChange(newSort) {\n    setParam('sort', newSort);\n  }\n\n  function handleTodayChange(v) {\n    setParam('today', v ? '1' : null);\n  }\n\n  function handlePriceChange(v) {\n    setParam('price', v || null);\n  }\n\n  // ── Loading state ──\n  if (catPending || (category && categoriesPending)) {\n    return (\n      <main className=\"flex min-w-0 w-full flex-col\" aria-busy=\"true\">\n        <MarketplaceStyles />\n        <h1 className=\"sr-only\">Loading category</h1>\n        <div className=\"h-14 bg-surface border-b border-border animate-pulse\" aria-hidden=\"true\" />\n        {tagline && (\n          <section key=\"category-banner\" aria-hidden=\"true\" className=\"category-banner\" data-tint={slug}>\n            <div key=\"banner-copy\">\n              <h1 className=\"category-banner-title\">{slug.charAt(0).toUpperCase() + slug.slice(1)}</h1>\n              <p className=\"category-banner-tagline\">{tagline}</p>\n            </div>\n          </section>\n        )}\n        <CategorySkeleton tab={tab} />\n      </main>\n    );\n  }\n\n  // ── Error fetching category ──\n  if (catError) {\n    return (\n      <main>\n        <h1 className=\"sr-only\">Category</h1>\n        <ErrorState\n          illustration={<StateArt kind=\"error\" />} message=\"We couldn't load this category.\"\n          onRetry={() => catRefetch()}\n          className=\"mt-16\"\n        />\n      </main>\n    );\n  }\n\n  // ── Not found (null returned by getCategory) ──\n  if (category == null) {\n    return (\n      <main>\n        <EmptyState\n          heading=\"h1\"\n          illustration={<StateArt kind=\"missing\" />}\n          title=\"Category not found\"\n          text=\"This category doesn't exist or may have moved.\"\n          action={{ label: 'Go Home', onClick: () => navigate('/') }}\n          className=\"mt-16\"\n        />\n      </main>\n    );\n  }\n\n  // ── Effective category slug for search ──\n  // When sub is selected, search by sub; otherwise search by parent slug\n  // (CONTRACT §2: \"Filtering by a parent slug includes its children\")\n  const effectiveCategory = sub ?? slug;\n\n  // ── Build search params ──\n  /** @type {import('../../services/contract').SearchParams} */\n  const searchBase = {\n    category: effectiveCategory,\n    availableToday: today ? true : false,\n    ...(sortParam ? { sort: sortParam } : {}),\n  };\n\n  const productParams = {\n    ...searchBase,\n    ...(minPrice !== undefined ? { minPrice } : {}),\n    ...(maxPrice !== undefined ? { maxPrice } : {}),\n  };\n\n  const businessParams = { ...searchBase };\n\n  return (\n    <main className=\"marketplace-category flex min-w-0 w-full flex-col pb-4\">\n      <MarketplaceStyles />\n      <PageHeader title={tagline ? 'Shop by category' : category.name} titleAs={tagline ? 'p' : 'h1'} fallbackTo=\"/\" actions={<LocationChip />} />\n      {tagline && (\n        <section key=\"category-banner\" className=\"category-banner\" data-tint={slug}>\n          <CategoryArt slug={slug} />\n          <div key=\"banner-copy\">\n            <h1 className=\"category-banner-title\">{category.name}</h1>\n            <p className=\"category-banner-tagline\">{tagline}</p>\n          </div>\n        </section>\n      )}\n\n      <CategoryFilters\n        tabsId={tabsId}\n        tab={tab}\n        onTabChange={handleTabChange}\n        children={children}\n        sub={sub}\n        onSubChange={handleSubChange}\n        sort={sortParam}\n        onSortChange={handleSortChange}\n        today={today}\n        onTodayChange={handleTodayChange}\n        price={priceParam}\n        onPriceChange={handlePriceChange}\n      />\n\n      <div className=\"marketplace-results mt-4\" role=\"tabpanel\" id={`${tabsId}-panel-${tab}`} aria-labelledby={`${tabsId}-tab-${tab}`} tabIndex={0}>\n        {tab === 'products' ? (\n          <ProductGrid params={productParams} />\n        ) : (\n          <BusinessList params={businessParams} />\n        )}\n      </div>\n    </main>\n  );\n}\n",
  'src/styles/marketplace.css': () => "@import \"./editorial-cards.css\";\n@import \"./detail-layout.css\";\n\n.app-shell:has(:is(.marketplace-search, .marketplace-category, .marketplace-saved, .product-detail, .business-detail)) {\n  background: var(--color-bg);\n}\n\n.marketplace-filters { background: var(--color-bg); }\n.marketplace-filters :is(.search-input, select), .marketplace-filter-form select {\n  background: var(--color-surface);\n  border-color: color-mix(in srgb, var(--color-primary) 60%, var(--color-border));\n}\n.marketplace-filters .location-pill { background: var(--color-lavender); }\n:is(.marketplace-filters, .marketplace-filter-form) button[aria-pressed=\"false\"] { background: var(--color-lavender); }\n:is(.marketplace-tabs, .business-tabs) [role=\"tab\"]:hover { background: var(--color-lavender); }\n:is(.marketplace-tabs, .business-tabs) [role=\"tab\"]:active,\n:is(.marketplace-filters, .marketplace-filter-form) button[aria-pressed]:active { background: var(--color-home-accent); color: var(--color-ink); filter: none; }\n\n.results-count { font-size: var(--text-meta); font-weight: 700; color: var(--color-body); }\n.marketplace-card-skeleton { border-radius: var(--radius-editorial-card); }\n.marketplace-results :is(.product-card-copy, .business-card-copy) { padding: .75rem; }\n.marketplace-results .product-title + span { font-size: var(--text-section-title); }\n\n.category-banner {\n  position: relative;\n  display: flex;\n  align-items: center;\n  gap: clamp(12px, 3vw, 32px);\n  margin: 12px var(--spacing-screen);\n  height: 116px;\n  border-radius: var(--radius-editorial-card);\n  box-shadow: var(--shadow-editorial-md);\n  padding-inline: clamp(12px, 4vw, 48px) calc(var(--spacing-screen) + var(--spacing-icon-xl) * 1.75);\n  background: radial-gradient(ellipse at 88% 12%, var(--color-surface), transparent 55%), var(--tint);\n  color: var(--color-ink);\n}\n.category-banner img { position: absolute; inset-inline-end: var(--spacing-screen); width: calc(var(--spacing-icon-xl) * 1.55); height: auto; border-radius: 24%; }\n.category-banner-title { font: 800 1.5rem/1.12 var(--font-heading); color: var(--color-primary); text-transform: capitalize; }\n.category-banner-tagline { margin-top: .25rem; font-size: var(--text-meta); line-height: 1.25; }\n@media (width >= 48rem) {\n  .category-banner { height: 144px; }\n  .category-banner-title { font-size: var(--text-page-title-desktop); }\n  .category-banner-tagline { font-size: var(--text-reading); }\n}\n@media (width < 26rem) {\n  .category-banner-title { font-size: clamp(20px, 1.5rem, 8vw); }\n  .category-banner-tagline { font-size: clamp(14px, .875rem, 5vw); }\n}\n\n.marketplace-empty.state-layout {\n  width: min(100% - 2 * var(--spacing-screen), 34rem);\n  margin-inline: auto;\n  border: 1px solid var(--color-border);\n  border-radius: var(--radius-card-lg);\n  background: var(--color-lavender);\n  padding: 1.5rem;\n  overflow-wrap: anywhere;\n}\n.marketplace-empty .section-heading { font-size: var(--text-section-title); }\n\n.product-detail .gallery-frame { border-radius: var(--radius-card-lg); box-shadow: var(--shadow-marketplace-card); }\n.product-detail .gallery-track { border-radius: inherit; }\n.product-detail .gallery-thumbnails button {\n  inline-size: 3.5rem;\n  block-size: 3.5rem;\n  border-radius: var(--radius-btn);\n  background: var(--color-surface);\n}\n.product-detail .gallery-thumbnails button:active { background: var(--color-home-accent); }\n.product-detail .gallery-thumbnails button > span { margin: 2px; border-radius: inherit; overflow: hidden; }\n.product-info { display: flex; flex-direction: column; gap: 1.5rem; }\n.product-info > * { margin-block: 0; }\n.product-info .product-detail-price { font-size: clamp(2rem, 3vw, 2.75rem); line-height: 1.1; }\n.product-info .section-heading { font-size: var(--text-section-title); }\n.product-seller {\n  display: grid;\n  gap: .75rem;\n  border: 1px solid var(--color-border);\n  border-radius: var(--radius-card-lg);\n  background: var(--color-surface);\n  padding: 1rem;\n}\n.product-seller-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }\n.product-seller-link { display: flex; min-width: 0; align-items: center; gap: .75rem; border-radius: var(--radius-btn); }\n.product-review-link { display: inline-flex; min-height: 2.75rem; align-items: center; border-radius: var(--radius-btn); padding-inline: .5rem; }\n.product-review-link:hover { background: var(--color-lavender); }\n.product-review-link:active { background: var(--color-home-accent); }\n.marketplace-contact { box-shadow: var(--shadow-marketplace-card); }\n.contact-heading { display: none; }\n\n:is(.marketplace-contact, .marketplace-empty) .bg-primary:not([disabled], [aria-disabled=\"true\"]):is(:hover, :active) {\n  background: var(--color-home-accent);\n  color: var(--color-ink);\n  opacity: 1;\n}\n.business-detail .business-banner { overflow: visible; border-radius: var(--radius-card-lg); background: var(--color-lavender); }\n.business-banner-media { height: 100%; overflow: hidden; border-radius: inherit; }\n.business-banner-logo {\n  position: absolute;\n  inset-inline-start: 1.25rem;\n  inset-block-end: -1.25rem;\n  box-shadow: var(--shadow-marketplace-card);\n  outline: 4px solid var(--color-surface);\n}\n.business-detail .business-tabs [role=\"tablist\"] {\n  position: relative;\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  border-radius: var(--radius-card) var(--radius-card) 0 0;\n}\n.business-tabs [role=\"tab\"]::after { display: none; }\n.business-tabs [role=\"tablist\"]::after {\n  content: '';\n  position: absolute;\n  inset: auto auto 0 0;\n  width: calc(100% / 3);\n  height: 3px;\n  border-radius: var(--radius-btn);\n  background: var(--color-primary);\n  pointer-events: none;\n}\n.business-tabs [role=\"tablist\"]:has([role=\"tab\"]:nth-child(2)[aria-selected=\"true\"])::after { transform: translateX(100%); }\n.business-tabs [role=\"tablist\"]:has([role=\"tab\"]:nth-child(3)[aria-selected=\"true\"])::after { transform: translateX(200%); }\n\n@media (width < 64rem) {\n  .product-detail .detail-media { padding-inline: .75rem; }\n  .business-detail .business-header { padding-top: .75rem; }\n  .business-detail .business-banner { width: auto; margin-inline: var(--spacing-screen); }\n  .business-detail .business-info { margin: 0; padding-top: 2rem; }\n}\n\n@media (width >= 64rem) {\n  .product-detail { grid-template-columns: minmax(0, 1.23fr) minmax(0, 1fr); }\n  .product-info { gap: 2rem; }\n  .business-detail .business-panel { padding-inline: 0; }\n  .marketplace-contact { border-radius: var(--radius-card-lg); background: var(--color-lavender); }\n  .contact-heading { display: block; margin-bottom: .25rem; }\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .business-tabs [role=\"tablist\"]::after { transition: transform var(--motion-standard) var(--ease-ui); }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  :is(.marketplace-filters, .marketplace-filter-form) :is(button, select) { transition: none; }\n}\n",
} };
const servers = {};
let chrome;
try {
  for (const [variant, patches] of Object.entries(variants)) {
    const root = resolve(variant === 'main' ? baseDirectory : headDirectory);
    const dir = join(scratch, variant);
    const originals = new Map();
    try {
      for (const [path, edit] of Object.entries(patches)) {
        const file = join(root, path);
        const original = await readFile(file, 'utf8');
        const changed = edit(original);
        if (original === changed) throw Error('Test variant did not change ' + path);
        originals.set(file, original);
        await writeFile(file, changed);
      }
      await buildFixture(root, dir);
    } finally {
      for (const [file, source] of originals) await writeFile(file, source);
    }
    const assets = await readdir(join(dir, 'assets'));
    console.log(JSON.stringify({ variant, styles: await Promise.all(assets.filter(name => name.endsWith('.css')).map(async file => [file, gzipSync(await readFile(join(dir, 'assets', file))).length])) }));
    servers[variant] = staticServer(dir);
    await listen(servers[variant]);
  }
  chrome = await launch({ chromeFlags: ['--headless=new', '--disable-background-networking', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--no-sandbox'] });
  for (const [name, route] of routes.filter(([name]) => name === 'Category')) {
    const applicable = Object.keys(variants);
    for (const method of ['simulate', 'devtools']) {
      for (let run = 1; run <= (method === 'simulate' ? 2 : 1); run++) {
        for (const variant of run % 2 ? applicable : [...applicable].reverse()) {
          const result = await navigate(servers[variant], chrome, route, method);
          const requests = run === 1 ? result.requests.filter(r => /\.css$|\.webp$|\.jpg$|\.svg$|ProductPage|CategoryPage|CategoryArt|CategoryFallback|index-.*\.js|jsx-runtime|createLucideIcon|woff2/.test(r.file)) : undefined;
          console.log(JSON.stringify({ route: name, variant, method, run, lcp: Math.round(result.data[0]), cls: result.data[1], observed: result.observedLcp, node: result.lcpNode, requests }));
        }
      }
    }
  }
} finally {
  await chrome?.kill();
  for (const server of Object.values(servers)) server.close();
  await rm(scratch, { recursive: true, force: true });
}
