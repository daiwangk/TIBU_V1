import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Skeleton from '../../components/ui/Skeleton';
import { useDigestShops } from '../../queries/notifications';

export default function DigestPage({ token }) {
  const { data, isPending, isError, error, refetch } = useDigestShops(token);
  return (
    <div className="min-h-svh bg-bg">
      <PageHeader title="Nearby shops" fallbackTo="/notifications" />
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-screen py-6">
        <h2 className="font-heading text-2xl font-bold text-primary">New within 5 km</h2>
        <p className="text-sm text-body">Shops from this update that are still public and near your saved area.</p>
        {isPending && <div role="status" aria-label="Loading nearby shops"><Skeleton className="h-20 w-full" /></div>}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isError && data?.length === 0 && <EmptyState title="No shops to show" text="This update may have expired, or your saved area or preferences may have changed."
          action={{ label: 'Notification settings', to: '/notifications/settings' }} />}
        {!isError && data?.map(shop => (
          <Button key={shop.slug} to={'/b/' + shop.slug} variant="secondary" className="h-auto min-h-12 whitespace-normal wrap-anywhere py-3">
            {shop.name}{shop.locality && ' · ' + shop.locality}
          </Button>
        ))}
      </main>
    </div>
  );
}
