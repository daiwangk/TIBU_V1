import { useLayoutEffect, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const cancelOn = ['pointerdown', 'wheel', 'keydown'];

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
    let y = window.scrollY;
    let observer;
    function stop(event) {
      if (event?.target.closest?.('.bottom-nav')) return;
      observer?.disconnect();
      for (const event of cancelOn) window.removeEventListener(event, stop);
      observer = undefined;
    }
    function restore() {
      window.scrollTo({ top: prior, behavior: 'instant' });
      y = window.scrollY;
      if (y >= prior - 1) stop();
    }
    if (!hash && prior != null) {
      // Retry only while a lazy outlet or list is too short. User input wins.
      observer = new ResizeObserver(restore);
      observer.observe(document.getElementById('main-content'));
      for (const event of cancelOn) window.addEventListener(event, stop, { passive: true });
      restore();
    } else if (!hash && (kind === 'PUSH' || (current && kind === 'REPLACE'))) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      y = 0;
    }
    function remember() { y = window.scrollY; }
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      // A reversal can leave the lazy outlet before its restored height is ready.
      const saved = observer ? prior : y;
      stop();
      window.removeEventListener('scroll', remember);
      positions.delete(key);
      positions.set(key, saved);
      if (positions.size > 20) positions.delete(positions.keys().next().value);
    };
  }, [key, kind, state, hash, current, positions, session]);

  return current ? null : last;
}
