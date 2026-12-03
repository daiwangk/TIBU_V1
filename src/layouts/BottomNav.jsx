import { NavLink } from 'react-router-dom';
import { Home, Search, Heart, User } from 'lucide-react';

const NAV_ITEMS = [
  ['/', 'Home', Home],
  ['/search', 'Search', Search],
  ['/saved', 'Saved', Heart],
  ['/profile', 'Profile', User],
];

export default function BottomNav({ hasEnquiryUnread }) {
  return (
    <nav aria-label="Main navigation" className="bottom-nav">
      {NAV_ITEMS.map(([to, label, Icon]) => {
        const unread = to === '/profile' && hasEnquiryUnread;
        return (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            aria-label={unread ? 'Profile, unread enquiries' : undefined}
            className="bottom-nav-link"
          >
            <span data-unread={unread ? '' : undefined}><Icon size={24} strokeWidth={1.75} aria-hidden="true" /></span>
            {label}
          </NavLink>
        );
      })}
    </nav>
  );
}
