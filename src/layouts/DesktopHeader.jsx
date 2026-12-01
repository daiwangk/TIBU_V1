import { Bell, Heart, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/brand/Logo';
import Tagline from '../components/brand/Tagline';
import LocationChip from '../components/LocationChip';
import SearchField from '../components/SearchField';
import { formatBadgeCount } from '../pages/notifications/notificationsModel';

function HeaderSearch({ mobile = false }) {
  const navigate = useNavigate();
  function submit(event) {
    event.preventDefault();
    const query = event.currentTarget.elements.q.value.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  }

  return (
    <form role="search" className="header-search" onSubmit={submit}>
      <SearchField
        name="q"
        label="Search products and businesses"
        placeholder="Search cakes, crochet, candles."
        enterKeyHint="search"
        autoComplete="off"
        onClick={mobile ? (event) => { if (!event.currentTarget.value.trim()) navigate('/search'); } : undefined}
      />
    </form>
  );
}

/** The desktop header also provides the compact Home header on phones. */
export default function DesktopHeader({ desktop, unread }) {
  const count = unread?.notifications ?? 0;
  const badge = formatBadgeCount(count);
  return (
    <header className="shell-header" data-sticky-header>
      <div className="shell-toolbar">
        <Link to="/" aria-label="Tibu home" className="header-brand"><Logo size="md" /></Link>
        {desktop && <HeaderSearch />}
        <LocationChip />
        {desktop && <Link to="/saved" className="header-action"><Heart size={20} strokeWidth={1.75} aria-hidden="true" />Saved</Link>}
        <Link
          to="/notifications"
          aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
          className="header-action"
        >
          <Bell size={22} strokeWidth={1.75} aria-hidden="true" />
          {badge && <span className="header-badge" aria-hidden="true">{badge}</span>}
        </Link>
        {desktop && (
          <Link
            to="/profile"
            aria-label={unread?.enquiries ? 'Profile, unread enquiries' : 'Profile'}
            className="header-action"
            data-unread={unread?.enquiries ? '' : undefined}
          >
            <User size={22} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
        {!desktop && <Tagline className="header-tagline" />}
      </div>
      {!desktop && <HeaderSearch mobile />}
    </header>
  );
}
