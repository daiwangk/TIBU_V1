import { cardPress } from '../lib/cardPress';
import { Link } from 'react-router-dom';
import Price from './Price';
import Distance from './Distance';
import ImagePlaceholder from './ui/ImagePlaceholder';
import Badge from './ui/Badge';
import CategoryImageArt from './CategoryImageArt';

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
    <article className={`catalog-card shrink-0 snap-start ${variant === 'row' ? 'w-40' : 'w-full'} ${className}`}>
      <Link
        {...cardPress}
        to={`/p/${id}`}
        className="product-link"
      >
        {/* Image */}
        <div className="product-media">
          <ImagePlaceholder className="card-media-inner" src={imageUrl} alt={name} eager={eager} fallback={<CategoryImageArt categorySlug={product.categorySlug} />} />

          {/* Available-today pill on the image (bottom-left; the save action owns the top-right corner) */}
          {availableToday && (
            <span className="absolute bottom-2 left-2">
              <Badge tone="success" className="availability-badge">Available today</Badge>
            </span>
          )}
        </div>

        {/* Body: name in ink, price as the stronger plum element */}
        <div className="product-card-copy">
          <p className="product-title">
            {name}
          </p>
          <Price value={price} size="md" className="catalog-price" />
          <div className="product-card-shop">
            <span className="product-shop">{businessName}</span>
            {distanceM != null && (
              <>
                <span className="text-muted text-xs">·</span>
                <Distance distanceM={distanceM} />
              </>
            )}
          </div>
        </div>
      </Link>
      {action && <span className="catalog-save">{action}</span>}
    </article>
  );
}
