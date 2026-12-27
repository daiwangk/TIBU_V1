import '../../styles/buyer.css';
import StateArt from '../../components/decor/StateArt';
import { useId, useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import BusinessCard from '../../components/BusinessCard';
import ProductCard from '../../components/ProductCard';
import ResultGrid from '../../components/ResultGrid';
import ResultSave from '../../components/ResultSave';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { parseSavedTab, stillSaved } from '../../lib/savedHelpers';
import { useSavedBusinesses, useSavedIds, useSavedProducts } from '../../queries/saved';
import MarketplaceStyles from '../../components/MarketplaceStyles';

/** Shaped like the ProductCard grid with 4:3 media. */
function GridSkeleton() {
  return (
    <div className="discovery-products" aria-busy="true" aria-label="Loading saved products">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="marketplace-card-skeleton flex flex-col overflow-hidden border border-border bg-surface" aria-hidden="true">
          <Skeleton className="product-media-skeleton h-auto w-full rounded-none" />
          <div className="flex flex-col gap-1 p-2.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shaped like BusinessCard: wide logo area and text lines. */
function ListSkeleton() {
  return (
    <div className="discovery-businesses" aria-busy="true" aria-label="Loading saved businesses">
      {[0, 1, 2].map((i) => (
        <div key={i} className="marketplace-card-skeleton flex flex-col overflow-hidden border border-border bg-surface" aria-hidden="true">
          <Skeleton className="business-logo-skeleton h-auto w-full rounded-none" />
          <div className="p-3"><Skeleton variant="text" lines={3} /></div>
        </div>
      ))}
    </div>
  );
}

/**
 * One tab's body: the four states for its list.
 * @param {{ query: import('@tanstack/react-query').UseQueryResult<any[]>, savedIds: string[]|undefined, kind: 'product'|'business' }} props
 */
function SavedListBody({ query, savedIds, kind }) {
  const isProducts = kind === 'product';

  if (query.isPending) return isProducts ? <GridSkeleton /> : <ListSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const items = stillSaved(query.data, savedIds);
  if (items.length === 0) {
    // The only place a bookmark appears; save itself is always the heart (D40).
    return (
      <EmptyState
        className="marketplace-empty"
        illustration={<StateArt kind="saved" />}
        title="Nothing saved yet!"
        text={
          isProducts
            ? 'Tap the heart on a product you love and it’ll be here when you come back.'
            : 'Tap the heart on a shop you love and it’ll be here when you come back.'
        }
        action={{ label: <>Explore Now <ArrowRight size={18} aria-hidden="true" /></>, to: '/' }}
      />
    );
  }

  const countRow = (
    <p className="results-count pb-4">
      {isProducts ? 'Saved products' : 'Saved businesses'} · {items.length}
    </p>
  );

  if (isProducts) {
    return (
      <>
        {countRow}
        <ResultGrid className="discovery-products">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} variant="grid" action={<ResultSave kind="product" id={p.id} overlay />} />
          ))}
        </ResultGrid>
      </>
    );
  }
  return (
    <>
      {countRow}
      <ResultGrid className="discovery-businesses">
        {items.map((b) => (
          <BusinessCard key={b.id} business={b} action={<ResultSave kind="business" id={b.id} />} />
        ))}
      </ResultGrid>
    </>
  );
}

function SavedList(props) {
  const listRef = useRef(null);
  const removal = useRef(null);

  function rememberRemoval(event) {
    const button = event.target.closest('button[aria-pressed="true"]');
    if (!button || document.activeElement !== button) return;

    const hearts = [...event.currentTarget.querySelectorAll('button[aria-pressed="true"]')];
    const index = hearts.indexOf(button);
    removal.current = { button, next: hearts[index + 1], previous: hearts[index - 1] };
  }

  useLayoutEffect(() => {
    const target = removal.current;
    if (!target || target.button.isConnected) return;
    removal.current = null;
    if (document.activeElement !== document.body) return;

    const next = [target.next, target.previous].find((button) => button?.isConnected);
    const fallback = listRef.current?.querySelector('button[aria-pressed="true"], .state-layout a, .state-layout button');
    (next ?? fallback)?.focus();
  });

  return (
    <div ref={listRef} onClickCapture={rememberRemoval}>
      <SavedListBody {...props} />
    </div>
  );
}

/** /saved (RequireAuth) — Products | Businesses, chosen with ?tab=. */
export default function SavedPage() {
  const [params, setParams] = useSearchParams();
  const tabsId = useId();
  const tab = parseSavedTab(params.get('tab'));
  const { data: savedIds } = useSavedIds();
  const products = useSavedProducts();
  const businesses = useSavedBusinesses();

  return (
    <div data-buyer="keeps" className="marketplace-saved min-h-svh bg-bg">
      <MarketplaceStyles />
      <header data-sticky-header className="marketplace-filters route-sticky z-10">
        <h1 className="px-screen pt-5 pb-2 font-heading text-3xl font-extrabold text-primary">Saved</h1>
        <Tabs
          id={tabsId}
          className="marketplace-tabs px-screen"
          label="Saved content"
          value={tab}
          onChange={(value) => setParams({ tab: value }, { replace: true })}
          items={[
            { value: 'products', label: 'Products' },
            { value: 'businesses', label: 'Businesses' },
          ]}
        />
      </header>
      <main>
        <nav aria-label="Your activity" className="buyer-history">
          <Link className="control-focus" to="/recent">Recently viewed</Link>
          <Link className="control-focus" to="/connected">Previously connected</Link>
        </nav>
        <section className="marketplace-results px-screen pt-4 pb-8" role="tabpanel" id={`${tabsId}-panel-${tab}`} aria-labelledby={`${tabsId}-tab-${tab}`} tabIndex={0}>
          {tab === 'products' ? (
            <SavedList key="products" query={products} savedIds={savedIds?.productIds} kind="product" />
          ) : (
            <SavedList key="businesses" query={businesses} savedIds={savedIds?.businessIds} kind="business" />
          )}
        </section>
      </main>
    </div>
  );
}
