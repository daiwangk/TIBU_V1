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
  return (
    <div data-kind={kind} aria-busy={busy}
      className={`discovery-scroll ${className}`}
    >
      {children}
    </div>
  );
}
