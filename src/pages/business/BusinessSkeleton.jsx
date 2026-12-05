import Skeleton from '../../components/ui/Skeleton';
import MarketplaceStyles from '../../components/MarketplaceStyles';
import PageHeader from '../../components/ui/PageHeader';
import SearchResultsSkeleton from '../search/SearchResultsSkeleton';

export default function BusinessSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title="Loading..." titleAs="p" fallbackTo="/" />
      <main className="business-detail" aria-busy="true">
        <MarketplaceStyles />
        <h1 className="sr-only">Loading business</h1>
        <section className="business-header">
          <div className="business-banner">
            <Skeleton variant="rect" className="business-banner-media absolute inset-0" />
            <Skeleton variant="circle" size="xl" className="business-banner-logo" />
          </div>
          <div className="business-info">
            <div className="mt-3 w-full space-y-2">
              <Skeleton variant="text" lines={1} className="h-6 w-2/3" />
              <Skeleton variant="text" lines={1} className="h-4 w-1/3" />
              <Skeleton variant="text" lines={1} className="h-4 w-1/2" />
            </div>
          </div>
        </section>
        <div className="business-tabs flex gap-4 border-b border-border px-screen py-2">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="rect" className="h-6 w-20 rounded" />)}
        </div>
        <div className="business-panel detail-end"><SearchResultsSkeleton tab="products" /></div>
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
