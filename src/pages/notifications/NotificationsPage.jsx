import '../../styles/buyer.css';
import DigestPage from './DigestPage';
import { useMe } from '../../queries/me';
import { useUnreadCounts } from '../../queries/notifications';
import { isReview, notificationDestination } from './notificationsModel';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bell } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Skeleton from '../../components/ui/Skeleton';
import NotificationRow from './NotificationRow';
import { groupNotificationsByDay } from './notificationsModel';
import { useInfiniteNotifications, useMarkNotificationsRead, usePendingNotificationReads } from '../../queries/notifications';

const PAGE_SIZE = 20;

export default function NotificationsPage() {
  const [params] = useSearchParams();
  const token = params.get('digest');
  if (/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token ?? '')) return <DigestPage token={token} />;
  return <Inbox />;
}

function Inbox() {
  const navigate = useNavigate();
  const { data: profile, isError: profileError } = useMe();
  const { data: unread } = useUnreadCounts();
  const readIds = usePendingNotificationReads();

  const {
    data, isPending, isError, refetch, fetchNextPage,
    hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError,
  } = useInfiniteNotifications({ limit: PAGE_SIZE });

  const markReadMutation = useMarkNotificationsRead();

  // Combine initial batch with any loaded extra batches, deduplicated
  const rawItems = data?.pages.flat() ?? [];
  const seen = new Set();
  const items = rawItems
    .filter((n) => {
      if (isReview(n) && (profile?.role !== 'admin' || profileError || isError)) return false;
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    })
    .map((item) => ({
      ...item,
      readAt:
        readIds.has(item.id)
          ? item.readAt ?? new Date().toISOString()
          : item.readAt,
    }));

  const hasUnread = items.some((item) => !item.readAt) || (hasNextPage && unread?.notifications > 0);

  const handleMarkAllRead = () => {
    markReadMutation.mutate('all');
  };

  const handleTapItem = (item) => {
    if (!item.readAt) {
      markReadMutation.mutate([item.id]);
    }
    const destination = notificationDestination(item);
    if (destination) navigate(destination);
  };

  const { today, earlier } = groupNotificationsByDay(items);

  const headerActions = (
    <Button
      variant="ghost"
      size="sm"
      disabled={markReadMutation.isPending || !hasUnread}
      onClick={handleMarkAllRead}
      className="text-xs"
    >
      Mark all as read
    </Button>
  );

  return (
    <div data-buyer="updates" className="min-h-screen bg-bg pb-12">
      <PageHeader title="Notifications" fallbackTo="/" actions={headerActions} />

      <main className="mx-auto w-full max-w-2xl px-screen pt-4">
        {!profileError && profile?.role === 'admin' && (
          <Button to="/admin" variant="secondary" className="mb-4">Review pending applications</Button>
        )}
        {markReadMutation.isError && (
          <ErrorState message="Couldn’t mark as read. Your updates are still here."
            onRetry={() => markReadMutation.mutate(markReadMutation.variables)} />
        )}
        {isPending && items.length === 0 && (
          <div className="flex flex-col gap-3" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3 rounded-card border border-border bg-surface p-4">
                <Skeleton variant="circle" size="md" />
                <div className="flex-1">
                  <Skeleton variant="text" lines={2} />
                </div>
              </div>
            ))}
          </div>
        )}

        {isError && items.length === 0 && (
          <ErrorState
            message="We couldn't load your notifications. Please try again."
            onRetry={() => refetch()}
          />
        )}

        {!isPending && !isError && items.length === 0 && (
          <EmptyState
            icon={<Bell size={32} strokeWidth={1.75} aria-hidden="true" />}
            title="No notifications yet"
            text="Enquiries, shop decisions and nearby updates will appear here."
          />
        )}

        {items.length > 0 && (
          <div className="flex flex-col gap-6">
            {today.length > 0 && (
              <section aria-labelledby="today-heading">
                <h2
                  id="today-heading"
                  className="mb-2 px-1 font-heading text-xs font-bold uppercase tracking-wider text-muted"
                >
                  Today
                </h2>
                <div className="flex flex-col gap-2">
                  {today.map((item) => (
                    <NotificationRow key={item.id} item={item} onTap={handleTapItem} />
                  ))}
                </div>
              </section>
            )}

            {earlier.length > 0 && (
              <section aria-labelledby="earlier-heading">
                <h2
                  id="earlier-heading"
                  className="mb-2 px-1 font-heading text-xs font-bold uppercase tracking-wider text-muted"
                >
                  Earlier
                </h2>
                <div className="flex flex-col gap-2">
                  {earlier.map((item) => (
                    <NotificationRow key={item.id} item={item} onTap={handleTapItem} />
                  ))}
                </div>
              </section>
            )}

            {isFetchNextPageError && (
              <ErrorState
                message="We couldn't load more notifications. Please try again."
                onRetry={() => fetchNextPage({ cancelRefetch: false })}
              />
            )}

            {hasNextPage && !isFetchNextPageError && (
              <div className="mt-2 flex justify-center">
                <Button
                  variant="secondary"
                  disabled={isFetching}
                  loading={isFetchingNextPage}
                  onClick={() => fetchNextPage({ cancelRefetch: false })}
                >
                  Load more
                </Button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
