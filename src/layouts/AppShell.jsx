import { Suspense, useEffect, useSyncExternalStore } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import { useUnreadCounts } from '../queries/notifications';
import { useAuthStore } from '../stores/auth.js';
import BottomNav from './BottomNav';
import DesktopHeader from './DesktopHeader';
import { isBottomNavHidden } from './navVisibility';
import { useShellTitle } from './useRouteTitle';

const desktopQuery = () => window.matchMedia('(min-width: 64rem)');
const isDesktop = () => desktopQuery().matches;

function watchDesktop(change) {
  const media = desktopQuery();
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

// Chromium can leave keyboard focus behind a sticky row when it considers the
// target inside the viewport. Clear the actual visible header stack.
function clearStickyHeaders(target) {
  if (target.closest('[data-sticky-header], dialog')) return;
  let bottom = 0;
  for (const header of document.querySelectorAll('[data-sticky-header]')) {
    const rect = header.getBoundingClientRect();
    if (rect.height && rect.top <= bottom + 1) bottom = Math.max(bottom, rect.bottom);
  }
  const top = target.getBoundingClientRect().top;
  if (top < bottom) {
    window.scrollBy(0, top - bottom - 8);
  }
}

function RouteContent({ hash, pathname }) {
  useEffect(() => {
    if (!hash) return;
    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    const observer = new MutationObserver(reveal);
    function reveal() {
      const target = document.getElementById(id);
      if (!target) return;
      observer.disconnect();
      target.scrollIntoView();
      clearStickyHeaders(target);
    }
    observer.observe(document.getElementById('main-content'), { childList: true, subtree: true });
    reveal();
    return () => observer.disconnect();
  }, [hash, pathname]);
  return <Outlet />;
}

export default function AppShell() {
  const { pathname, hash } = useLocation();
  const desktop = useSyncExternalStore(watchDesktop, isDesktop);
  const home = pathname === '/';
  const animate = useNavigationType() === 'PUSH';
  const sessionVersion = useAuthStore((state) => state.sessionVersion);
  const { data: unread } = useUnreadCounts();
  useShellTitle(pathname);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      {(desktop || home) && <DesktopHeader key={sessionVersion} desktop={desktop} unread={unread} />}
      <div className="shell-body">
        <div
          id="main-content"
          tabIndex={-1}
          className={animate ? 'shell-content page-entry' : 'shell-content'}
          onFocus={(event) => {
            const { target } = event;
            requestAnimationFrame(() => {
              if (document.activeElement === target) clearStickyHeaders(target);
            });
          }}
        >
          <Suspense key={sessionVersion} fallback={<div className="route-loading" role="status" aria-label="Loading"><Spinner size={32} /></div>}>
            <RouteContent hash={hash} pathname={pathname} />
          </Suspense>
        </div>
        {!desktop && !isBottomNavHidden(pathname) && <BottomNav key={sessionVersion} hasEnquiryUnread={Boolean(unread?.enquiries)} />}
      </div>
    </div>
  );
}
