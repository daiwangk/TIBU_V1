import ResultGrid from '../../components/ResultGrid';
import StateArt from '../../components/decor/StateArt';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import ProductCard from '../../components/ProductCard';
import BusinessCard from '../../components/BusinessCard';
import ResultSave from '../../components/ResultSave';
import SearchResultsSkeleton from './SearchResultsSkeleton';

/**
 * Search results body with the four data states: responsive product and business grids,
 * and "Load more" while there are further pages. Presentational only — SearchPage owns the queries.
 *
 * @param {{
 *   tab: 'products' | 'businesses',
 *   query: { isPending: boolean, isError: boolean, refetch: () => unknown, fetchNextPage: () => unknown, hasNextPage?: boolean, isFetchingNextPage: boolean },
 *   items: any[],
 *   q: string,
 *   filterCount: number,
 *   onResetFilters: () => void,
 *   onBrowseAllAreas?: () => void,
 *   onClearQuery: () => void,
 *   onOpenResult: () => void,   // called when a result link is opened (remembers the search)
 * }} props
 */
export default function SearchResults({ tab, query, items, q, filterCount, onResetFilters, onOpenResult, onBrowseAllAreas, onClearQuery }) {
  if (query.isPending) return <SearchResultsSkeleton tab={tab} />;

  if (query.isError) {
    return (
      <div className="flex-1 flex items-center justify-center py-12">
        <ErrorState illustration={<StateArt kind="error" />} message="We couldn't load the search results." onRetry={() => query.refetch()} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-start justify-center px-screen py-6">
        <EmptyState
          className="marketplace-empty"
          illustration={<StateArt kind="results" />}
          title={q ? `No results for "${q}".` : 'No results for these filters.'}
          text={onBrowseAllAreas ? 'Look in more neighbourhoods or try a different search.' : 'Try another search or change your area.'}
          action={onBrowseAllAreas
            ? { label: 'Search all areas', onClick: onBrowseAllAreas }
            : filterCount > 0
              ? { label: 'Clear filters', onClick: onResetFilters }
              : q ? { label: 'Clear search', onClick: onClearQuery } : undefined}
        />
      </div>
    );
  }

  return (
    <div
      className="marketplace-results flex flex-col gap-4 px-screen py-6"
      onClickCapture={(event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (event.target instanceof Element && event.target.closest('a')) onOpenResult();
      }}
    >
      <p className="results-count"><span key={items.length}>{items.length}</span> {items.length === 1 ? 'result' : 'results'}{query.hasNextPage ? ' shown' : ''}</p>
      {tab === 'products' ? (
        <ResultGrid className="discovery-products">
          {items.map((item) => (
            <ProductCard key={item.id} product={item} action={<ResultSave kind="product" id={item.id} overlay />} />
          ))}
        </ResultGrid>
      ) : (
        <ResultGrid className="discovery-businesses">
          {items.map((item) => (
            <BusinessCard key={item.id} business={item} action={<ResultSave kind="business" id={item.id} />} />
          ))}
        </ResultGrid>
      )}

      {query.hasNextPage && (
        <Button
          variant="secondary"
          onClick={() => query.fetchNextPage()}
          loading={query.isFetchingNextPage}
          className="w-full"
        >
          {query.isFetchingNextPage ? 'Loading...' : 'Load more'}
        </Button>
      )}
    </div>
  );
}
