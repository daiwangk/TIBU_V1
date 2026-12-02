const PULSE = 'block rounded bg-border motion-safe:animate-pulse';

/**
 * Skeletons matching `BusinessCard` at the Home row width (288px: logo + 4 text lines).
 * @param {{ count?: number }} props
 */
export default function BusinessRowSkeleton({ count = 2 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div
      key={i}
      aria-hidden="true"
      className="business-row-skeleton"
    >
      <span className="business-logo-skeleton" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={`${PULSE} h-5 w-3/4`} />
        <span className={`${PULSE} h-3 w-1/2`} />
        <span className={`${PULSE} h-3 w-2/3`} />
        <span className={`${PULSE} h-3 w-16`} />
      </div>
    </div>
  ));
}
