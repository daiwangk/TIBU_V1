import Skeleton from '../../components/ui/Skeleton';

/**
 * Loading skeleton shaped like the Search results:
 * responsive product and business grids matching the populated cards.
 *
 * @param {{ tab: 'products' | 'businesses' }} props
 */
export default function SearchResultsSkeleton({ tab }) {
  return (
    <div
      className={`marketplace-results px-screen py-6 ${tab === 'products' ? 'discovery-products' : 'discovery-businesses'}`}
      aria-busy="true"
      aria-label="Loading results"
    >
      {tab === 'products'
        ? Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="marketplace-card-skeleton flex w-full flex-col overflow-hidden border border-border bg-surface"
            >
              <Skeleton variant="rect" className="product-media-skeleton h-auto w-full rounded-none" />
              <div className="flex flex-col gap-1 p-2.5">
                <Skeleton variant="rect" className="h-4 w-full" />
                <Skeleton variant="rect" className="h-4 w-3/4" />
                <Skeleton variant="rect" className="h-5 w-16" />
                <Skeleton variant="rect" className="h-3 w-24" />
              </div>
            </div>
          ))
        : Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="marketplace-card-skeleton flex w-full flex-col overflow-hidden border border-border bg-surface"
            >
              <Skeleton variant="rect" className="business-logo-skeleton h-auto w-full rounded-none" />
              <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
                <Skeleton variant="rect" className="h-4 w-3/4" />
                <Skeleton variant="rect" className="h-3 w-1/2" />
                <Skeleton variant="rect" className="h-3 w-2/3" />
                <Skeleton variant="rect" className="h-3 w-16" />
              </div>
            </div>
          ))}
    </div>
  );
}
