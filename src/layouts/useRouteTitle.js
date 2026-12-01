import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const titles = {
  search: 'Search', saved: 'Saved', recent: 'Recently viewed', connected: 'Previously connected',
  profile: 'Profile', enquiries: 'Messages', notifications: 'Notifications', privacy: 'Privacy',
  help: 'Help', terms: 'Terms', about: 'About', login: 'Log in', signup: 'Sign up',
  'forgot-password': 'Forgot password', 'reset-password': 'Reset password', auth: 'Signing in',
  p: 'Product', b: 'Business', category: 'Category', sell: 'Sell on Tibu', seller: 'Seller dashboard',
  admin: 'Admin', dev: 'UI gallery',
};

export function useShellTitle(pathname) {
  useLayoutEffect(() => {
    const [, section, subpage] = pathname.split('/');
    let title = Object.hasOwn(titles, section) ? titles[section] : 'Page not found';
    if (!section) title = '';
    if (section === 'profile' && subpage === 'edit') title = 'Edit profile';
    if (section === 'notifications' && subpage) title = 'Notification settings';
    document.title = title ? `${title} · Tibu` : 'Tibu';
  }, [pathname]);
}

/** Entity screens replace the shell title once they have their own data. */
export default function useRouteTitle(title) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = `${title} · Tibu`;
  }, [pathname, title]);
}
