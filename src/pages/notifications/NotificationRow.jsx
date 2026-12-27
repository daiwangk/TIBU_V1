import { formatRelativeTime } from '../../lib/format';
import { ClipboardCheck } from 'lucide-react';
import { isReview, notificationAction, getNotificationIcon } from './notificationsModel';

/**
 * Single interactive notification card.
 *
 * @param {{
 *   item: import('../../services/contract').Notification,
 *   onTap: (item: import('../../services/contract').Notification) => void,
 * }} props
 */
export default function NotificationRow({ item, onTap }) {
  const { Icon, bg } = isReview(item) ? { Icon: ClipboardCheck, bg: 'bg-lavender text-primary' } : getNotificationIcon(item.type);
  const action = notificationAction(item);
  const isUnread = !item.readAt;

  return (
    <button data-unread={isUnread || undefined}
      type="button"
      onClick={() => onTap(item)}
      className={`flex w-full min-h-12 items-start gap-3 rounded-card border text-left p-3.5 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isUnread
          ? 'border-primary/20 bg-lavender/40 hover:bg-lavender/60'
          : 'border-border bg-surface hover:bg-surface/80'
      }`}
    >
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${bg}`}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="font-heading text-sm font-semibold text-ink wrap-anywhere">
            {isUnread && <span className="sr-only">Unread: </span>}
            {item.title}
          </p>
          <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()} className="font-body text-xs text-muted">
            {formatRelativeTime(item.createdAt)}
          </time>
        </div>
        <p className="mt-0.5 font-body text-xs text-body wrap-anywhere">{item.body}</p>
        {action && <span className="mt-2 block text-sm font-semibold text-primary">{action}</span>}
        {item.productUnavailable && (
          <p className="mt-1 font-body text-xs text-muted">Product no longer available</p>
        )}
      </div>

      {isUnread && (
        <span
          className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
