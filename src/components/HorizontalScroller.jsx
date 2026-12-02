/**
 * Horizontal scroll row with scroll-snap and 16px gutters.
 * The scrollbar is hidden visually but remains functional.
 *
 * @param {{
 *   children: React.ReactNode,
 *   className?: string,
 *   kind?: 'products' | 'businesses',
 * }} props
 */
export default function HorizontalScroller({ children, kind, className = '' }) {
  return (
    <div data-kind={kind}
      className={`discovery-scroll ${className}`}
    >
      {children}
    </div>
  );
}
