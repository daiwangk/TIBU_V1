import { useLayoutEffect, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** History entries can share a URL but still have different scroll positions. */
export default function useShellHistory(session) {
  const { key, pathname, search, hash, state } = useLocation();
  const kind = useNavigationType();
  const [positions] = useState(() => new Map());
  const [last, setLast] = useState(null);
  const current = pathname === '/search';
  if (current && last?.key !== key) setLast({ query: search, key, session });
  if (!current && last && last.session !== session) setLast(null);

  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = previous;
      positions.clear();
    };
  }, [positions, session]);

  useLayoutEffect(() => {
    const prior = positions.get(kind === 'POP' ? key : state?.resume);
    let y = prior ?? scrollY;
    let observer, cancel;
    function stop(event) {
      if (event?.target.closest?.('.bottom-nav')) return;
      observer?.disconnect();
      cancel?.abort();
      if (event) y = scrollY;
      observer = undefined;
    }
    function restore() {
      window.scrollTo({ top: prior, behavior: 'instant' });
      if (scrollY >= prior - 1) {
        y = scrollY;
        stop();
      }
    }
    if (!hash && prior != null) {
      // Retry only while a lazy outlet or list is too short. User input wins.
      observer = new ResizeObserver(restore);
      observer.observe(document.getElementById('main-content'));
      cancel = new AbortController();
      for (const event of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(event, stop, { passive: true, signal: cancel.signal });
      restore();
    } else if (!hash && (kind === 'PUSH' || (current && kind === 'REPLACE'))) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      y = 0;
    }
    // Reuse the history listener. Only write on a deliberate direction change.
    const root = document.documentElement;
    let edge = 0;
    let compact = false;
    function remember() {
      if (!observer) y = scrollY;
      const top = Math.max(0, scrollY);
      edge = compact ? Math.max(edge, top) : Math.min(edge, top);
      if (compact ? top < 6 || edge - top > 32 : top > 68 && top - edge > 46) {
        compact = !compact;
        edge = top;
        root.toggleAttribute('data-compact', compact);
      }
    }
    remember();
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      // A reversal can leave the lazy outlet before its restored height is ready.
      stop();
      root.removeAttribute('data-compact');
      window.removeEventListener('scroll', remember);
      positions.delete(key);
      positions.set(key, y);
      if (positions.size > 20) positions.delete(positions.keys().next().value);
    };
  }, [key, kind, state, hash, current, positions, session]);

  return current ? null : last;
}
