import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// Row offsets are local to one history entry, never persisted across reloads.
const offsets = new Map();

/**
 * Horizontal scroll row with scroll-snap and 16px gutters.
 * The scrollbar is hidden visually but remains functional.
 *
 * @param {{
 *   children: React.ReactNode,
 *   className?: string,
 *   busy?: boolean,
 *   kind?: 'products' | 'businesses',
 * }} props
 */
export default function HorizontalScroller({ children, kind, busy, className = '' }) {
  const row = useRef(null);
  const { key } = useLocation();
  useLayoutEffect(() => {
    if (busy) return;
    const node = row.current;
    const section = node.closest('section[aria-label]')?.getAttribute('aria-label');
    if (!section) return;
    const id = key + '/' + section;
    if (offsets.has(id)) node.scrollTo({ left: offsets.get(id), behavior: 'instant' });
    return () => {
      offsets.delete(id);
      if (node.scrollLeft) offsets.set(id, node.scrollLeft);
      if (offsets.size > 40) offsets.delete(offsets.keys().next().value);
    };
  }, [busy, key]);

  return (
    <div ref={row} data-kind={kind} aria-busy={busy}
      className={`discovery-scroll ${className}`}
    >
      {children}
    </div>
  );
}
