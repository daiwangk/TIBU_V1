import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import { useUnreadCounts } from '../queries/notifications';
import { useAuthStore } from '../stores/auth.js';
import useShellHistory from './useShellHistory';
import BottomNav from './BottomNav';
import DesktopHeader from './DesktopHeader';
import { isBottomNavHidden } from './navVisibility';
import { useShellTitle } from './useRouteTitle';

const DiscoveryUpdates = import.meta.env.VITE_FEATURES_ACCOUNT_DELETION === 'true'
  ? lazy(() => import('./DiscoveryUpdates.jsx')) : null;

const desktopQuery = window.matchMedia('(min-width: 64rem)');
const isDesktop = () => desktopQuery.matches;

function watchDesktop(change) {
  desktopQuery.addEventListener('change', change);
  return () => desktopQuery.removeEventListener('change', change);
}

// Some phone keyboards resize the visual viewport only. No scroll polling.
function watchKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  function resize() {
    const field = document.activeElement;
    const typing = field?.matches('input, textarea, [contenteditable="true"]');
    const open = !!typing && viewport.scale === 1 && innerHeight - viewport.height > 96;
    root.toggleAttribute('data-keyboard', open);
    if (open && !field.closest('dialog')) {
      const box = field.getBoundingClientRect();
      if (box.bottom > viewport.offsetTop + viewport.height || box.top < viewport.offsetTop) {
        field.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
  }
  const controller = new AbortController();
  const { signal } = controller;
  viewport.addEventListener('resize', resize, { signal });
  document.addEventListener('focusin', resize, { signal });
  return () => {
    controller.abort();
    root.removeAttribute('data-keyboard');
  };
}

// Chromium can leave keyboard focus behind a sticky row when it considers the
// target inside the viewport. Clear the actual visible header stack.
function clearStickyHeaders(target) {
  if (target.closest('[data-sticky-header],dialog')) return;
  let bottom = 0;
  for (const header of document.querySelectorAll('[data-sticky-header]')) {
    const { top, bottom: edge } = header.getBoundingClientRect();
    if (top <= bottom + 1) bottom = Math.max(bottom, edge);
  }
  const notice = document.querySelector('[data-sonner-toast][data-front="true"]');
  if (notice) bottom = Math.max(bottom, notice.getBoundingClientRect().bottom);
  const rect = target.getBoundingClientRect();
  const bar = document.querySelector('.bottom-nav, .detail-contact');
  const end = bar && getComputedStyle(bar).position === 'sticky'
    ? bar.getBoundingClientRect().top : innerHeight;
  if (rect.top < bottom) window.scrollBy(0, rect.top - bottom - 8);
  else if (rect.bottom > end && rect.height < end - bottom) window.scrollBy(0, rect.bottom - end + 8);
}

function RouteContent() {
  const { hash, pathname } = useLocation();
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
  const { pathname } = useLocation();
  const action = useNavigationType();
  const desktop = useSyncExternalStore(watchDesktop, isDesktop);
  const sessionVersion = useAuthStore((state) => state.sessionVersion);
  const { data: unread } = useUnreadCounts();
  const search = useShellHistory(sessionVersion);
  useEffect(watchKeyboard, []);
  useShellTitle(pathname);

  return (
    <div className="app-shell">
      {DiscoveryUpdates && <Suspense fallback={null}><DiscoveryUpdates /></Suspense>}
      <a href="#main-content" className="skip-link">Skip to content</a>
      {(desktop || pathname === '/') && <DesktopHeader key={sessionVersion} resume={search} desktop={desktop} unread={unread} />}
      <div className="shell-body" data-return={action === 'POP' ? '' : undefined}>
        <div
          id="main-content"
          tabIndex={-1}
          className="shell-content"
          onFocus={(event) => {
            const { target } = event;
            requestAnimationFrame(() => {
              if (document.activeElement === target) clearStickyHeaders(target);
            });
          }}
        >
          <Suspense key={sessionVersion} fallback={<main className="route-loading"><h1 className="sr-only">Loading</h1><Spinner size={32} /></main>}>
            <RouteContent />
          </Suspense>
        </div>
        {!desktop && !isBottomNavHidden(pathname) && <BottomNav key={sessionVersion} search={search} hasEnquiryUnread={Boolean(unread?.enquiries)} />}
      </div>
    </div>
  );
}
