import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const titles = {
  __proto__: null,
  p: 'Product', b: 'Business', enquiries: 'Messages', recent: 'Recently viewed',
  connected: 'Previously connected', sell: 'Sell on Tibu', seller: 'Seller dashboard',
  auth: 'Signing in', dev: 'UI gallery', login: 'Log in', signup: 'Sign up',
  'profile/edit': 'Edit profile',
};

export function useShellTitle(pathname) {
  useLayoutEffect(() => {
    const [, section, subpage] = pathname.split('/');
    if (!section) {
      document.title = 'Tibu';
      return;
    }
    const title = section === 'notifications' && subpage ? 'Notification settings'
      : titles[`${section}/${subpage}`] ?? titles[section] ?? section[0].toUpperCase() + section.slice(1).replace('-', ' ');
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
