import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Heart, User } from 'lucide-react';

const NAV_ITEMS = [
  ['/', 'Home', Home],
  ['/search', 'Search', Search],
  ['/saved', 'Saved', Heart],
  ['/profile', 'Profile', User],
];

/** Navigation remains in document flow, including safe area and enlarged labels. */
export default function BottomNav({ hasEnquiryUnread, search }) {
  const { pathname, search: query } = useLocation();
  const section = pathname.startsWith('/category/') ? '/search' : pathname;
  return (
    <nav aria-label="Main navigation" className="bottom-nav">
      <div className="dock-track">
        {NAV_ITEMS.map(([to, label, Icon]) => {
          const unread = to === '/profile' && hasEnquiryUnread;
          const resume = to === '/search' && search;
          const active = section === to;
          return (
            <Link
              key={to}
              to={resume ? to + search.query : active && pathname === to ? to + query : to}
              state={resume ? { resume: search.key } : undefined}
              aria-current={active ? (section === pathname ? 'page' : 'location') : undefined}
              aria-label={unread ? 'Profile, unread enquiries' : undefined}
              className="bottom-nav-link"
            >
              <span data-unread={unread ? '' : undefined}><Icon size={21} aria-hidden="true" /></span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
