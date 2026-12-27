import { cardPress } from '../lib/cardPress';
import { Link } from 'react-router-dom';
import Rating from './Rating';
import Distance from './Distance';
import ImagePlaceholder from './ui/ImagePlaceholder';
import CategoryImageArt from './CategoryImageArt';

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
    <article className={`catalog-card ${className}`}>
      <Link
        {...cardPress}
        to={`/b/${slug}`}
        className="business-link"
      >
        {/* Logo */}
        <div className="business-logo">
          <ImagePlaceholder className="card-media-inner" src={business.bannerUrl || logoUrl} alt="" eager={eager} bg="mint" fallback={<CategoryImageArt categorySlug={business.categorySlug} />} />
        </div>

        {/* Info */}
        <div className="business-card-copy">
          {business.bannerUrl && logoUrl && <img className="maker-seal" loading="lazy" width="36" height="36" alt="" src={logoUrl} onError={e => { e.currentTarget.hidden = true; }} />}
          <p className="business-name">{name}</p>
          <p className="business-category">{categoryName}</p>
          <div className="business-card-place">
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
      {action && <span className="catalog-save">{action}</span>}
    </article>
  );
}
