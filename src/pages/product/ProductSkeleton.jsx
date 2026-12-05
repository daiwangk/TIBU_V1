import Skeleton from '../../components/ui/Skeleton';
import MarketplaceStyles from '../../components/MarketplaceStyles';

/**
 * Loading skeleton matching the ProductPage layout.
 */
export default function ProductSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* Top bar skeleton */}
      <div data-sticky-header className="flex items-center justify-between px-screen py-3 bg-surface border-b border-border route-sticky z-10">
        <Skeleton variant="circle" size="sm" />
        <Skeleton variant="rect" className="h-5 w-24 rounded" />
        <Skeleton variant="circle" size="sm" />
      </div>

      <main className="product-detail" aria-busy="true">
        <MarketplaceStyles />
        <h1 className="sr-only">Loading product</h1>
        <div className="detail-media"><Skeleton variant="rect" className="gallery-frame aspect-square h-auto w-full" /></div>
        <div className="product-info detail-end">

          <div className="space-y-2">
            <Skeleton variant="rect" className="h-6 w-3/4 rounded" />
            <Skeleton variant="rect" className="h-8 w-1/3 rounded" />
          </div>

          <div className="product-seller flex items-center gap-3">
            <Skeleton variant="circle" size="md" />
            <div className="flex-1 space-y-1.5">
              <Skeleton variant="rect" className="h-4 w-32 rounded" />
              <Skeleton variant="rect" className="h-3 w-24 rounded" />
            </div>
          </div>

          {/* Description skeleton */}
          <div className="space-y-2 pt-2">
            <Skeleton variant="rect" className="h-4 w-28 rounded" />
            <Skeleton variant="text" lines={3} />
          </div>

          {/* Details skeleton */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Skeleton variant="rect" className="h-16 rounded-card" />
            <Skeleton variant="rect" className="h-16 rounded-card" />
          </div>
        </div>
        <div className="detail-contact">
          <Skeleton variant="rect" className="h-11 w-full rounded-btn" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton variant="rect" className="h-11 rounded-btn" />
            <Skeleton variant="rect" className="h-11 rounded-btn" />
          </div>
        </div>
      </main>
    </div>
  );
}
