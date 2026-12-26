import ResultGrid from '../../components/ResultGrid';
import StateArt from '../../components/decor/StateArt';
import ProductCard from '../../components/ProductCard';
import ResultSave from '../../components/ResultSave';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import SearchResultsSkeleton from '../search/SearchResultsSkeleton';
import Button from '../../components/ui/Button';
import { useInfiniteProductSearch } from '../../queries/catalog';

/**
 * Infinite product grid for the category page.
 *
 * @param {{ params: import('../../services/contract').SearchParams }} props
 */
export default function ProductGrid({ params }) {
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProductSearch(params);

  if (isPending) return <SearchResultsSkeleton tab="products" />;

  if (isError) {
    return (
      <ErrorState
        illustration={<StateArt kind="error" />} message="We couldn't load products. Please try again."
        onRetry={() => refetch()}
      />
    );
  }

  const allProducts = data?.pages.flat() ?? [];

  if (allProducts.length === 0) {
    return (
      <EmptyState
        className="marketplace-empty mx-screen"
        illustration={<StateArt kind="results" />}
        title="No products found"
        text="Try changing the filters or check back later."
      />
    );
  }

  return (
    <section aria-label="Products" className="flex flex-col gap-4 pb-8">
      <p className="results-count px-screen"><span key={allProducts.length}>{allProducts.length}</span> {allProducts.length === 1 ? 'product' : 'products'}{hasNextPage ? ' shown' : ''}</p>
      <ResultGrid className="discovery-products px-screen">
        {allProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            variant="grid"
            action={<ResultSave kind="product" id={product.id} overlay />}
          />
        ))}
      </ResultGrid>

      {hasNextPage && (
        <div className="flex justify-center px-screen">
          <Button
            variant="secondary"
            size="md"
            loading={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            aria-label="Load more products"
          >
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}
