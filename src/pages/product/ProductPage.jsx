import useRouteTitle from '../../layouts/useRouteTitle';
import { MessageCircle, PackageX, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import ContactButtons from '../../components/ContactButtons';
import EnquirySheet from '../../components/EnquirySheet';
import FulfilmentInfo from '../../components/FulfilmentInfo';
import Distance from '../../components/Distance';
import ImageGallery from '../../components/ImageGallery';
import Price from '../../components/Price';
import Rating from '../../components/Rating';
import SaveButton from '../../components/SaveButton';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import IconButton from '../../components/ui/IconButton';
import PageHeader from '../../components/ui/PageHeader';
import { useProduct } from '../../queries/catalog';
import { useContactAction } from '../../queries/contact.js';
import { useTrackView } from '../../queries/activity.js';
import { useMyThread } from '../../queries/enquiries.js';
import { useMyBusiness } from '../../queries/seller.js';
import ProductDetailsList from './ProductDetailsList';
import ProductSkeleton from './ProductSkeleton';

/**
 * Product detail page loaded directly from its URL parameter.
 * Handles loading skeleton, not found, error, and data states.
 */
export default function ProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { data: product, isLoading, isError, error, refetch } = useProduct(productId);
  useRouteTitle(product?.name);
  useTrackView('product', productId, { enabled: !!product });
  const { start: startContact, pendingChannel, ready: contactReady } = useContactAction();
  const { data: myBusiness } = useMyBusiness();
  const { data: existingThreadId } = useMyThread(product?.businessId);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const isOwner = Boolean(myBusiness?.id && product?.businessId && myBusiness.id === product.businessId);

  function handleEnquiryClick() {
    if (existingThreadId) {
      navigate(`/enquiries/${encodeURIComponent(existingThreadId)}`);
      return;
    }
    setEnquiryOpen(true);
  }

  if (isLoading) {
    return <ProductSkeleton />;
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-bg">
        <PageHeader title="Product" fallbackTo="/" />
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-bg">
        <PageHeader title="Product" fallbackTo="/" />
        <EmptyState
          icon={<PackageX size={32} aria-hidden="true" />}
          title="This product isn't available"
          text="The item you're looking for might have been removed or is no longer listed."
          action={{
            label: 'Back to Home',
            onClick: () => navigate('/'),
          }}
        />
      </div>
    );
  }

  const { business } = product;

  function handleShare() {
    if (navigator.share) {
      navigator
        .share({
          title: product.name,
          text: `Check out ${product.name} on Tibu!`,
          url: window.location.href,
        })
        .catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).then(
        () => toast('Link copied to clipboard'),
        () => toast("Couldn't copy the link"),
      );
    } else {
      toast("Couldn't copy the link — copy it from the address bar");
    }
  }

  function handleContact(channel) {
    if (business) startContact(channel, { business, product });
  }

  const headerActions = (
    <>
      <SaveButton kind="product" id={product.id} />
      <IconButton label="Share" onClick={handleShare}>
        <Share2 size={20} aria-hidden="true" />
      </IconButton>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title="Tibu" titleAs="p" fallbackTo="/" actions={headerActions} />

      <main className="flex-1 space-y-4 px-screen pt-3 pb-4">
        {/* Image Gallery */}
        <ImageGallery images={product.images} name={product.name} />

        {/* Business Row */}
        {business && (
          <Link
            to={`/b/${business.slug}`}
            className="flex items-center gap-3 p-3 rounded-card bg-surface border border-border hover:bg-lavender/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar src={business.logoUrl} name={business.name} size={40} />
            <div className="flex-1 min-w-0">
              <p className="font-heading font-semibold text-ink text-sm truncate">
                {business.name}
              </p>
              <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
                <span className="truncate">{business.locality}</span>
                <Distance distanceM={business.distanceM} />
              </div>
            </div>
          </Link>
        )}

        {/* Product Title and Price */}
        <div>
          <h1 className="font-heading font-bold text-ink text-xl leading-snug">
            {product.name}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <Price value={product.price} size="lg" />
            {product.availableToday && (
              <Badge tone="success">Available today</Badge>
            )}
          </div>
          {business && (
            <Link
              to={`/b/${business.slug}?tab=reviews`}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={`${business.name} reviews`}
            >
              <Rating rating={business.rating} />
              <span className="font-body text-sm text-muted">
                {business.reviewCount > 0
                  ? `(${business.reviewCount} ${business.reviewCount === 1 ? 'review' : 'reviews'})`
                  : '(no reviews yet)'}
              </span>
            </Link>
          )}
          <FulfilmentInfo
            className="mt-1"
            deliveryAvailable={product.deliveryAvailable}
            pickupAvailable={product.pickupAvailable}
            deliveryTime={product.deliveryTime}
          />
        </div>

        {/* Product Details List (key-values) */}
        <ProductDetailsList details={product.details} />

        {/* Description */}
        {product.description && (
          <section className="mt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
              About this product
            </h2>
            <p className="text-sm text-body leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </section>
        )}
      </main>

      {/* Keep the bar in flow so it reserves its rendered height as it sticks. */}
      <footer className="sticky bottom-0 z-20 flex flex-col gap-2 border-t border-border bg-surface/95 px-screen pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom,0px))] backdrop-blur-sm">
        {!isOwner && (
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            onClick={handleEnquiryClick}
          >
            <MessageCircle size={18} aria-hidden="true" />
            Chat with seller
          </Button>
        )}
        <ContactButtons onContact={handleContact} loadingChannel={pendingChannel} disabled={!contactReady} />
      </footer>

      {product && !isOwner && (
        <EnquirySheet
          open={enquiryOpen}
          onClose={() => setEnquiryOpen(false)}
          business={{ id: product.businessId, name: product.businessName, slug: product.businessSlug }}
          product={{ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl }}
        />
      )}
    </div>
  );
}
