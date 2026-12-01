import { Link } from 'react-router-dom';
import Price from './Price';
import Distance from './Distance';
import ImagePlaceholder from './ui/ImagePlaceholder';
import Badge from './ui/Badge';

/**
 * Product card.
 *
 * @param {{
 *   product: import('../services/contract').ProductSummary,
 *   variant?: 'row' | 'grid',
 *   action?: React.ReactNode,
 *   className?: string,
 *   eager?: boolean,
 * }} props
 * `action` (e.g. SaveButton) sits over the image corner, next to the link rather than inside it.
 */
export default function ProductCard({ product, variant = 'grid', action, className = '', eager = false }) {
  const {
    id,
    name,
    price,
    imageUrl,
    businessName,
    distanceM,
    availableToday,
  } = product;

  return (
    <article className={`relative shrink-0 snap-start ${variant === 'row' ? 'w-40' : 'w-full'} ${className}`}>
      <Link
        to={`/p/${id}`}
        className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface text-inherit no-underline press-feedback hover:border-sage focus-visible:ring-2 focus-visible:ring-primary"
      >
        {/* Image */}
        <div className="relative w-full aspect-square overflow-hidden">
          <ImagePlaceholder src={imageUrl} alt={name} eager={eager} />

          {/* Available-today pill on the image (bottom-left; the save action owns the top-right corner) */}
          {availableToday && (
            <span className="absolute bottom-2 left-2">
              <Badge tone="success">Available today</Badge>
            </span>
          )}
        </div>

        {/* Body: name in ink, price as the stronger plum element */}
        <div className="flex flex-col gap-1 p-2.5">
          <p className="font-body text-sm font-semibold text-ink line-clamp-2 leading-snug">
            {name}
          </p>
          <Price value={price} size="md" />
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-body min-w-0 text-sm text-muted truncate">{businessName}</span>
            {distanceM != null && (
              <>
                <span className="text-muted text-xs">·</span>
                <Distance distanceM={distanceM} />
              </>
            )}
          </div>
        </div>
      </Link>
      {action && <span className="absolute top-1 right-1">{action}</span>}
    </article>
  );
}
