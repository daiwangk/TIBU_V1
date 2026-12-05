import DetailContactSkeleton from '../../components/DetailContactSkeleton';
import PageHeader from '../../components/ui/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import MarketplaceStyles from '../../components/MarketplaceStyles';

/**
 * Loading skeleton matching the ProductPage layout.
 */
export default function ProductSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title="Tibu" titleAs="p" fallbackTo="/" actions={
        <>
          <span className="grid size-11 place-items-center"><Skeleton variant="circle" size="sm" /></span>
          <span className="grid size-11 place-items-center"><Skeleton variant="circle" size="sm" /></span>
        </>
      } />

      <main className="product-detail" aria-busy="true">
        <MarketplaceStyles />
        <h1 className="sr-only">Loading product</h1>
        <div className="detail-media"><Skeleton variant="rect" className="gallery-frame aspect-square h-auto w-full" /></div>
        <div className="product-info detail-end">

          <div className="product-intro">
            <Skeleton className="h-7.5 max-w-3/4 lg:h-9.5" />
            <Skeleton className="mt-2 h-9 max-w-1/3 lg:h-12" />
          </div>

          <div className="product-seller">
            <div className="product-seller-heading">
              <div className="product-seller-link">
                <Skeleton variant="circle" size="lg" />
                <div className="w-28 space-y-1.5">
                  <Skeleton />
                  <Skeleton className="h-3 max-w-3/4" />
                </div>
              </div>
              <Skeleton className="max-w-12" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-6 max-w-20 rounded-full" />
              <Skeleton className="h-6 max-w-20 rounded-full" />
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
        <DetailContactSkeleton />
      </main>
    </div>
  );
}
