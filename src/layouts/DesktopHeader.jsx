import { useState } from 'react';
import { Bell, Heart, Search, User } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/brand/Logo';
import Tagline from '../components/brand/Tagline';
import LocationChip from '../components/LocationChip';
import SearchField from '../components/SearchField';
import { formatBadgeCount } from '../pages/notifications/notificationsModel';

/** The desktop header also provides the compact Home header on phones. */
export default function DesktopHeader({ desktop, unread, resume }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onSearch = pathname === '/search';
  const previous = resume?.query ?? '';
  const [dismissed, dismiss] = useState(false);
  const previousQuery = new URLSearchParams(previous).get('q');
  const count = unread?.notifications ?? 0;
  const badge = formatBadgeCount(count);
  function submit(event) {
    event.preventDefault();
    const query = event.currentTarget.elements.q.value.trim();
    navigate(query ? '/search?q=' + encodeURIComponent(query) : '/search' + previous);
  }

  const search = desktop && onSearch ? (
    <button type="button" className="header-search header-resume control-focus"
      onClick={() => document.querySelector('.marketplace-search input[type=search]')?.focus()}>
      Search
    </button>
  ) : (
    <form key={pathname} role="search" className="header-search" onSubmit={submit}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) dismiss(false);
      }}
      onKeyDown={(event) => {
        const input = event.currentTarget.elements.q;
        if (event.key === 'ArrowDown' && desktop && previous && !input.value) {
          event.preventDefault();
          dismiss(false);
          const menu = event.currentTarget.querySelector('.search-history');
          requestAnimationFrame(() => menu?.focus());
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          dismiss(true);
          input.focus();
        }
      }}>
      <SearchField
        name="q"
        label="Search products and businesses"
        placeholder="Search cakes, crochet, candles…"
        enterKeyHint="search"
        autoComplete="off"
        onClick={(event) => {
          if (!desktop && !event.currentTarget.value.trim()) {
            navigate('/search' + previous, { state: { focusSearch: true } });
          }
        }}
      />
      {desktop && previous && (
        <Link hidden={dismissed} className="search-history control-focus" to={'/search' + previous} state={{ resume: resume.key }}>
          <Search size={18} aria-hidden="true" />
          <span className="truncate">{previousQuery || 'Search'}</span>
        </Link>
      )}
    </form>
  );
  return (
    <header className="shell-header" data-sticky-header>
      <div className="shell-toolbar">
        <Link to="/" aria-label="Tibu home" className="header-brand"><Logo /></Link>
        <LocationChip />
        {desktop && search}
        {desktop && <NavLink to="/" end className="header-action header-home">Home</NavLink>}
        {desktop && <NavLink to="/saved" className="header-action"><Heart size={20} aria-hidden="true" />Saved</NavLink>}
        <NavLink
          to="/notifications"
          aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
          className="header-action"
        >
          <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
          {badge && <span className="header-badge" aria-hidden="true">{badge}</span>}
        </NavLink>
        {desktop && (
          <NavLink
            to="/profile"
            aria-label={unread?.enquiries ? 'Profile, unread enquiries' : 'Profile'}
            className="header-action"
            data-unread={unread?.enquiries ? '' : undefined}
          >
            <User size={20} strokeWidth={1.75} aria-hidden="true" />
            <span className="header-profile-label">Profile</span>
          </NavLink>
        )}
        {!desktop && <Tagline className="header-tagline" />}
      </div>
      {!desktop && search}
    </header>
  );
}
