import { useState, useRef, useId, useLayoutEffect } from 'react';
import { MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import ImagePlaceholder from '../../components/ui/ImagePlaceholder';
import CategoryImageArt from '../../components/CategoryImageArt';
import Distance from '../../components/Distance';
import FulfilmentInfo from '../../components/FulfilmentInfo';
import Rating from '../../components/Rating';

/**
 * @param {{ business: import('../../services/contract').BusinessDetail }} props
 */
export default function BusinessHeader({ business }) {
  const [isClamped, setIsClamped] = useState(true);
  const [showToggle, setShowToggle] = useState(false);
  const textRef = useRef(null);
  const descriptionId = useId();

  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text || !isClamped) return;

    const updateToggle = () => setShowToggle(text.scrollHeight > text.clientHeight);
    updateToggle();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateToggle) : null;
    observer?.observe(text);

    let active = true;
    document.fonts?.ready.then(() => {
      if (active) updateToggle();
    });
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [business.description, isClamped]);

  return (
    <section className="business-header">
      {/* Banner */}
      <div className="business-banner">
        <ImagePlaceholder
          src={business.bannerUrl || business.products?.find(p => p.imageUrl)?.imageUrl}
          alt={`${business.name} banner`}
          aspect="16/9"
          width={1200}
          height={675}
          bg="blush"
          className="business-banner-media"
          fallback={<CategoryImageArt categorySlug={business.categorySlug} />}
          eager
          fetchPriority="high"
        />
        <Avatar src={business.logoUrl} name={business.name} size={64} className="business-banner-logo" />
      </div>

      {/* Info Content */}
      <div className="business-info">
        <div className="w-full">
          <h1 className="font-heading font-extrabold text-ink text-2xl leading-tight lg:text-3xl">
            {business.name}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-body text-sm font-semibold text-primary">
              {business.categoryName}
            </p>
            {business.establishedYear != null && (
              <Badge tone="neutral">Est. {business.establishedYear}</Badge>
            )}
          </div>

          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-2 text-sm">
            <span className="flex items-center gap-1 text-muted">
              <MapPin size={14} aria-hidden="true" />
              {business.locality}
            </span>
            {business.distanceM != null && (
              <>
                <span className="text-muted text-xs">•</span>
                <Distance distanceM={business.distanceM} />
              </>
            )}
            <span className="text-muted text-xs">•</span>
            <Rating rating={business.rating} reviewCount={business.reviewCount} />
          </div>

          <FulfilmentInfo
            className="mt-3"
            deliveryAvailable={business.deliveryAvailable}
            pickupAvailable={business.pickupAvailable}
            deliveryTime={business.deliveryTime}
          />

          {business.description && (
            <div className="mt-4 space-y-1">
              <h2 className="font-heading text-lg font-extrabold">About</h2>
              <p
                ref={textRef}
                id={descriptionId}
                className={`font-body text-sm text-body leading-relaxed whitespace-pre-line ${
                  isClamped ? 'line-clamp-4' : ''
                }`}
              >
                {business.description}
              </p>
              {showToggle && (
                <button
                  type="button"
                  onClick={() => setIsClamped(!isClamped)}
                  aria-expanded={!isClamped}
                  aria-controls={descriptionId}
                  className="flex min-h-11 items-center gap-1 rounded-btn text-primary text-sm font-semibold hover:opacity-80 active:opacity-70 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {isClamped ? (
                    <>Read more <ChevronDown size={16} aria-hidden="true" /></>
                  ) : (
                    <>Show less <ChevronUp size={16} aria-hidden="true" /></>
                  )}
                </button>
              )}
            </div>
          )}
          <dl className="shop-totals">
            <div><dt>Products</dt><dd>{business.products.length}</dd></div>
            <div><dt>Reviews</dt><dd>{business.reviewCount}</dd></div>
            <div><dt>Ready today</dt><dd>{business.products.filter(p => p.availableToday).length}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
