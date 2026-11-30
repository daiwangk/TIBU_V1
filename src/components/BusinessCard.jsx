import { Link } from 'react-router-dom';
import Rating from './Rating';
import Distance from './Distance';
import ImagePlaceholder from './ui/ImagePlaceholder';

/**
 * Business card.
 *
 * @param {{
 *   business: import('../services/contract').BusinessSummary,
 *   action?: React.ReactNode,
 *   className?: string,
 *   eager?: boolean,
 * }} props
 * `action` (e.g. SaveButton) sits next to the link, not inside it, so it is never a button nested in a link.
 */
export default function BusinessCard({ business, action, className = '', eager = false }) {
  const {
    slug,
    name,
    categoryName,
    logoUrl,
    locality,
    distanceM,
    rating,
    reviewCount,
  } = business;

  return (
    <article className={`relative ${className}`}>
      <Link
        to={`/b/${slug}`}
        className={`flex items-center gap-3 rounded-card border border-border bg-surface p-3 text-inherit no-underline press-feedback hover:border-sage focus-visible:ring-2 focus-visible:ring-primary ${action ? 'pr-12' : ''}`}
      >
        {/* Logo */}
        <div className="relative size-14 shrink-0 overflow-hidden rounded-card">
          <ImagePlaceholder src={logoUrl} alt={`${name} logo`} eager={eager} bg="mint" iconSize={20} />
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
          <p className="font-heading font-bold text-ink text-base leading-tight truncate">{name}</p>
          <p className="font-body text-sm text-muted truncate">{categoryName}</p>
          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
            <span className="font-body text-sm text-muted">{locality}</span>
            {distanceM != null && (
              <>
                <span className="text-muted text-xs">·</span>
                <Distance distanceM={distanceM} />
              </>
            )}
          </div>
          <Rating rating={rating} reviewCount={reviewCount} className="mt-0.5" />
        </div>
      </Link>
      {action && <span className="absolute top-1 right-1">{action}</span>}
    </article>
  );
}
