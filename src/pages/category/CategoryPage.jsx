import StateArt from '../../components/decor/StateArt';
import { useId } from 'react';
import { parsePriceRange } from '../../lib/priceRange';
import useRouteTitle from '../../layouts/useRouteTitle';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useCategory, useCategories, useInfiniteProductSearch, useInfiniteBusinessSearch } from '../../queries/catalog';
import PageHeader from '../../components/ui/PageHeader';
import LocationChip from '../../components/LocationChip';
import { useSearchOrigin } from '../../stores/location';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import CategoryLead from './CategoryLead';
import { distanceScope } from '../../lib/distanceScope';
import useSearchLocationScope from '../search/useSearchLocationScope';
import { taglines } from './taglines';
import CategorySkeleton from './CategorySkeleton';
import CategoryFilters from './CategoryFilters';
import ProductGrid from './ProductGrid';
import BusinessList from './BusinessList';
import MarketplaceStyles from '../../components/MarketplaceStyles';

/** Valid sort values per tab. Anything outside this set is dropped on tab change. */
const PRODUCT_SORT_VALUES = new Set(['distance', 'newest', 'price_asc', 'price_desc']);
const BUSINESS_SORT_VALUES = new Set(['distance', 'newest', 'rating']);
/**
 * Category hub page — /category/:slug
 *
 * URL params:
 *   ?sub=   — sub-category chip selection
 *   ?tab=   — 'products' | 'businesses' (default 'products')
 *   ?sort=  — sort value; omitted = hook default (distance-if-near else newest)
 *   ?today= — '1' = availableToday: true
 *   ?price= — inclusive bounds as min-max or legacy preset aliases (products only)
 */
export default function CategoryPage() {
  const { slug } = useParams();
  const tagline = Object.hasOwn(taglines, slug) && taglines[slug];
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const tabsId = useId();

  // URL param reads
  const subParam = searchParams.get('sub') || null;
  const tab = searchParams.get('tab') === 'businesses' ? 'businesses' : 'products';
  const rawSort = searchParams.get('sort') || '';
  const today = searchParams.get('today') === '1';
  const rawPrice = searchParams.get('price') || '';
  const origin = useSearchOrigin();

  useSearchLocationScope(origin, searchParams.has('scope'), setSearchParams);
  // The rail already requests active categories. Reuse that response for
  // the heading, retaining direct lookup for hidden slugs and list failures.
  const { data: allCategories, isPending: categoriesPending } = useCategories();
  const listed = allCategories?.find(item => item.slug === slug);
  const direct = useCategory(slug, { enabled: !listed && !categoriesPending });
  const category = listed ?? direct.data;
  const catPending = !listed && (categoriesPending || direct.isPending);
  const catError = !listed && direct.isError;
  const catRefetch = direct.refetch;
  useRouteTitle(category?.name);

  // Children of this category
  const children = (allCategories ?? []).filter((c) => c.parentSlug === slug);

  // Ignore URL values the page can't honour (unknown sub-category, sort from the other tab,
  // Nearest without a location, unknown price band) instead of sending them to the API.
  const sub = subParam && (allCategories === undefined || children.some((c) => c.slug === subParam)) ? subParam : null;
  const validSorts = tab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;
  const sortParam = validSorts.has(rawSort) && !(rawSort === 'distance' && !origin) ? rawSort : '';
  const priceValue = rawPrice === 'u500' ? '0-500' : rawPrice === 'a1000' ? '1000-' : rawPrice;
  const { price: priceParam = '', minPrice, maxPrice } = parsePriceRange(tab === 'products' ? priceValue : '');

  // ── URL param setters (all replace: true) ──

  function setParam(key, value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value == null || value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleTabChange(newTab) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (newTab === 'products') {
          next.delete('tab');
        } else {
          next.set('tab', newTab);
        }
        // Drop sort if not valid for new tab
        const validSorts = newTab === 'products' ? PRODUCT_SORT_VALUES : BUSINESS_SORT_VALUES;
        const currentSort = next.get('sort');
        if (currentSort && !validSorts.has(currentSort)) {
          next.delete('sort');
        }
        // Price is products-only; clean up when switching to businesses
        if (newTab === 'businesses') {
          next.delete('price');
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleSubChange(newSub) {
    setParam('sub', newSub);
  }

  function handleSortChange(newSort) {
    setParam('sort', newSort);
  }

  function handleTodayChange(v) {
    setParam('today', v ? '1' : null);
  }

  function handlePriceChange(v) {
    setParam('price', v || null);
  }

  // ── Effective category slug for search ──
  // When sub is selected, search by sub; otherwise search by parent slug
  // (CONTRACT §2: "Filtering by a parent slug includes its children")
  const effectiveCategory = sub ?? slug;

  // ── Build search params ──
  /** @type {import('../../services/contract').SearchParams} */
  const searchBase = {
    category: effectiveCategory,
    ...distanceScope(searchParams.get('scope'), origin),
    availableToday: today ? true : false,
    ...(sortParam ? { sort: sortParam } : {}),
  };

  const productParams = {
    ...searchBase,
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
  };

  // The six known top-level routes can request their first page alongside metadata.
  // Wait for validation on arbitrary slugs and deep links with a subcategory.
  const ready = !!category && !categoriesPending;
  const start = ready || (!!tagline && !subParam && (catPending || !!category));
  const products = useInfiniteProductSearch(productParams, { enabled: start && tab === 'products' });
  const shops = useInfiniteBusinessSearch(searchBase, { enabled: start && tab === 'businesses' });

  // Keep the keyed banner and title mounted when the loading content is replaced.
  // ── Loading state ──
  if (catPending || (category && categoriesPending)) {
    return (
      <main className="flex min-w-0 w-full flex-col" aria-busy="true">
        <MarketplaceStyles />
        <h1 className="sr-only">Loading category</h1>
        <div className="h-14 bg-surface border-b border-border animate-pulse" aria-hidden="true" />
        <div aria-hidden="true" className="collection-loading" />
        {tagline && (
          <section key="category-banner" aria-hidden="true" className="category-banner" data-tint={slug}>
            <div key="banner-copy">
              <h1 className="category-banner-title">{slug.charAt(0).toUpperCase() + slug.slice(1)}</h1>
              <p className="category-banner-tagline">{tagline}</p>
            </div>
          </section>
        )}
        <CategorySkeleton tab={tab} />
      </main>
    );
  }

  // ── Error fetching category ──
  if (catError) {
    return (
      <main>
        <h1 className="sr-only">Category</h1>
        <ErrorState
          illustration={<StateArt kind="error" />} message="We couldn't load this category."
          onRetry={() => catRefetch()}
          className="mt-16"
        />
      </main>
    );
  }

  // ── Not found (null returned by getCategory) ──
  if (category == null) {
    return (
      <main>
        <EmptyState
          heading="h1"
          illustration={<StateArt kind="missing" />}
          title="Category not found"
          text="This category doesn't exist or may have moved."
          action={{ label: 'Go Home', onClick: () => navigate('/') }}
          className="mt-16"
        />
      </main>
    );
  }

  return (
    <main className="marketplace-category flex min-w-0 w-full flex-col pb-4">
      <MarketplaceStyles />
      <PageHeader title={tagline ? 'Shop by category' : category.name} titleAs={tagline ? 'p' : 'h1'} fallbackTo="/" actions={<LocationChip />} />
      <CategoryLead category={category} categories={allCategories ?? []} tagline={tagline} tab={tab}
        results={tab === 'products' ? products : shops} params={tab === 'products' ? productParams : searchBase} />

      <CategoryFilters
        tabsId={tabsId}
        tab={tab}
        onTabChange={handleTabChange}
        children={children}
        sub={sub}
        onSubChange={handleSubChange}
        sort={sortParam}
        onSortChange={handleSortChange}
        today={today}
        onTodayChange={handleTodayChange}
        price={priceParam}
        onPriceChange={handlePriceChange}
      />

      <div className="marketplace-results mt-4" role="tabpanel" id={`${tabsId}-panel-${tab}`} aria-labelledby={`${tabsId}-tab-${tab}`} tabIndex={0}>
        {tab === 'products' ? (
          <ProductGrid query={products} />
        ) : (
          <BusinessList query={shops} />
        )}
      </div>
    </main>
  );
}
