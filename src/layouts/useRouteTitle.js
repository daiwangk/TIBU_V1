import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const titles = {
  p: 'Product', b: 'Business', enquiries: 'Messages', recent: 'Recently viewed',
  connected: 'Previously connected', sell: 'Sell on Tibu', seller: 'Seller dashboard',
  auth: 'Signing in', dev: 'UI gallery', login: 'Log in', signup: 'Sign up',
  'profile/edit': 'Edit profile', 'notifications/settings': 'Notification settings',
};

export function useShellTitle(pathname) {
  useLayoutEffect(() => {
    const [, section, subpage] = pathname.split('/');
    if (!section) {
      document.title = 'Tibu';
      return;
    }
    const key = section === 'notifications' && subpage ? 'notifications/settings' : section;
    const title = titles[`${section}/${subpage}`] ?? (Object.hasOwn(titles, key) ? titles[key] : section[0].toUpperCase() + section.slice(1).replace('-', ' '));
    document.title = `${title} · Tibu`;
  }, [pathname]);
}

/** Entity screens replace the shell title once they have their own data. */
export default function useRouteTitle(title) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = `${title} · Tibu`;
  }, [pathname, title]);
}
