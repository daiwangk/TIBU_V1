import ResultGrid from '../../components/ResultGrid';
import StateArt from '../../components/decor/StateArt';
import BusinessCard from '../../components/BusinessCard';
import ResultSave from '../../components/ResultSave';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import SearchResultsSkeleton from '../search/SearchResultsSkeleton';
import Button from '../../components/ui/Button';
import { useInfiniteBusinessSearch } from '../../queries/catalog';

/**
 * Infinite business list for the category page.
 *
 * @param {{ params: import('../../services/contract').SearchParams }} props
 */
export default function BusinessList({ params }) {
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteBusinessSearch(params);

  if (isPending) return <SearchResultsSkeleton tab="businesses" />;

  if (isError) {
    return (
      <ErrorState
        illustration={<StateArt kind="error" />} message="We couldn't load businesses. Please try again."
        onRetry={() => refetch()}
      />
    );
  }

  const allBusinesses = data?.pages.flat() ?? [];

  if (allBusinesses.length === 0) {
    return (
      <EmptyState
        className="marketplace-empty mx-screen"
        illustration={<StateArt kind="results" />}
        title="No businesses found"
        text="Try changing the filters or check back later."
      />
    );
  }

  return (
    <section aria-label="Businesses" className="flex flex-col gap-4 pb-8">
      <p className="results-count px-screen"><span key={allBusinesses.length}>{allBusinesses.length}</span> {allBusinesses.length === 1 ? 'business' : 'businesses'}{hasNextPage ? ' shown' : ''}</p>
      <ResultGrid className="discovery-businesses px-screen">
        {allBusinesses.map((business) => (
          <BusinessCard key={business.id} business={business} action={<ResultSave kind="business" id={business.id} />} />
        ))}
      </ResultGrid>

      {hasNextPage && (
        <div className="flex justify-center px-screen">
          <Button
            variant="secondary"
            size="md"
            loading={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            aria-label="Load more businesses"
          >
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}
