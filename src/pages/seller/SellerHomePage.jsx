import { Bell, ChevronRight, Clapperboard, ExternalLink, MessageCircle, Package, Pencil, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import Button from '../../components/ui/Button';
import Switch from '../../components/ui/Switch';
import { shouldToast, userMessage } from '../../lib/errors';
import { useMyThreads } from '../../queries/enquiries';
import { useSetAvailableToday } from '../../queries/seller';
import SellerPage from './SellerPage';
import SellerStatusBanner from './SellerStatusBanner';
import SellerStats from './SellerStats';
import { SWITCH_ROW } from './switchRow';

import { marketplaceQuotes } from '../../lib/quotePreview.js';
import { lazy, Suspense } from 'react';

const PreparationCard = lazy(() => import('./PreparationCard.jsx'));

function AvailableTodayCard({ business }) {
  const setAvailable = useSetAvailableToday();
  // Show the new value straight away while the save and refresh are in flight.
  const checked = setAvailable.isPending ? setAvailable.variables.value : business.availableToday;

  function handleChange(value) {
    setAvailable.mutate(
      { kind: 'business', id: business.id, value },
      {
        onSuccess: () => toast.success(value ? 'Your shop is available today' : 'Removed from Available today'),
        onError: (err) => !shouldToast(err) && toast.error(userMessage(err)),
      },
    );
  }

  return (
    <section aria-label="Available today" className="flex flex-col rounded-card border border-border bg-surface px-4 py-1">
      <Switch
        id="seller-available-today"
        className={SWITCH_ROW}
        label="My shop is available today"
        checked={checked}
        disabled={setAvailable.isPending}
        onChange={handleChange}
      />
      <p role="status" className="pb-3 font-body text-sm text-body">
        {setAvailable.isPending ? 'Updating availability…' : setAvailable.isError
          ? 'Could not save. Check the switch and try again.' : 'Shows your shop in Available today on Home. Resets at midnight.'}
      </p>
    </section>
  );
}

function QuickLinks({ business }) {
  const { data: threads } = useMyThreads({ as: 'seller' });
  const unreadCount = threads?.reduce((acc, t) => acc + (t.unreadCount || 0), 0) ?? 0;

  const nextAction = unreadCount > 0
    ? { to: '/seller/enquiries', label: `Open ${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}` }
    : business.status === 'approved'
      ? { to: '/seller/products/new', label: 'Add a product' }
      : null;
  const links = [
    { to: '/seller/products', label: 'Products', Icon: Package },
    { to: '/seller/videos', label: 'Videos', Icon: Clapperboard },
    { to: '/seller/business', label: 'Edit business', Icon: Pencil },
    { to: '/seller/enquiries', label: 'Messages', Icon: MessageCircle, count: unreadCount },
    { to: '/notifications', label: 'Notifications', Icon: Bell },
    { to: '/notifications/settings', label: 'Notification settings', Icon: Bell },
    { to: '/seller/reviews', label: 'Reviews', Icon: Star },
  ];
  if (business.status === 'approved') links.push({ to: `/b/${business.slug}`, label: 'View public page', Icon: ExternalLink });

  return (
    <nav aria-label="Seller sections" className="flex flex-col gap-3">
      <h2 className="seller-title text-2xl font-bold text-primary">Manage your shop</h2>
      {nextAction && <Button to={nextAction.to}>{nextAction.label}</Button>}
      <ul className="overflow-hidden rounded-card border border-border bg-surface">
        {links.map(({ to, label, Icon, count }) => (
          <li key={to} className="border-b border-border last:border-b-0">
            <Link
              to={to}
              className="flex min-h-12 items-center gap-3 px-4 py-3 font-body text-sm text-ink hover:bg-lavender/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
              <Icon size={20} strokeWidth={1.75} className="text-primary" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {count > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1.5 font-body text-xs font-semibold text-white">
                  {count}
                </span>
              )}
              <ChevronRight size={18} className="text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** /seller — the seller's home: the shop's status, Available today, basic figures and links to the rest. */
export default function SellerHomePage() {
  return (
    <SellerPage title="Seller home" backTo="/profile">
      {(business) => (
        <>
          <div className="flex items-center gap-4">
            {business.logoUrl && <img className="size-16 shrink-0 rounded-card bg-blush object-contain" src={business.logoUrl} alt="" />}
            <div className="min-w-0">
              <p className="seller-kicker">Seller studio</p>
              <h2 className="seller-title text-3xl font-bold text-primary">{business.name}</h2>
              <p className="mt-1 text-sm text-body">{[business.categoryName, business.locality].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          <SellerStatusBanner business={business} />
          {/* Home only lists approved shops, so the switch means nothing for any other status. */}
          {business.status === 'approved' && <AvailableTodayCard business={business} />}
          {marketplaceQuotes && business.status === 'approved' && (
            <Suspense fallback={null}>
              <PreparationCard businessId={business.id} />
            </Suspense>
          )}
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <QuickLinks business={business} />
            <SellerStats />
          </div>
        </>
      )}
    </SellerPage>
  );
}
