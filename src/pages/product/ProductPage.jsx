import StateArt from '../../components/decor/StateArt';
import ReportButton from '../grievance/ReportButton';
import useRouteTitle from '../../layouts/useRouteTitle';
import { CalendarClock, MessageCircle, Share2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import ContactButtons from '../../components/ContactButtons';
import CategoryImageArt from '../../components/CategoryImageArt';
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
import { marketplaceQuotes } from '../../lib/quotePreview.js';
import MarketplaceStyles from '../../components/MarketplaceStyles';

const QuoteRequestSheet = lazy(() => import('./QuoteRequestSheet.jsx'));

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
  const [quoteOpen, setQuoteOpen] = useState(false);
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
      <main className="min-h-svh bg-bg">
        <PageHeader title="Product" fallbackTo="/" />
        <ErrorState illustration={<StateArt kind="error" />} error={error} onRetry={() => refetch()} />
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-svh bg-bg">
        <PageHeader title="Product" fallbackTo="/" />
        <EmptyState
          illustration={<StateArt kind="missing" />}
          title="This product isn't available"
          text="The item you're looking for might have been removed or is no longer listed."
          action={{
            label: 'Back to Home',
            onClick: () => navigate('/'),
          }}
        />
      </main>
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
      <ReportButton key={product.id} targetType="product" targetId={product.id} />
      <SaveButton kind="product" id={product.id} />
      <IconButton label="Share" onClick={handleShare}>
        <Share2 size={20} aria-hidden="true" />
      </IconButton>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title="Tibu" titleAs="p" fallbackTo="/" actions={headerActions} />

      <main className="product-detail">
        <MarketplaceStyles />
        {/* Image Gallery */}
        <div className="detail-media">
          <ImageGallery images={product.images} name={product.name} imageFallback={<CategoryImageArt categorySlug={product.categorySlug} />} />
        </div>

        <div className="product-info detail-end">
          <div className="product-intro">
            <h1 className="font-heading font-extrabold text-ink text-2xl leading-tight lg:text-3xl">
              {product.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <Price value={product.price} size="lg" className="product-detail-price" />
              {product.availableToday && (
                <Badge tone="success">Available today</Badge>
              )}
            </div>
          </div>

          <section className="product-seller" aria-label="Seller and fulfilment">
            {business && (
              <div className="product-seller-heading">
                <Link to={`/b/${business.slug}`} className="product-seller-link control-focus">
                  <Avatar src={business.logoUrl} name={business.name} size={48} className="product-seller-avatar" />
                  <div className="min-w-0">
                    <p className="font-heading font-extrabold text-ink">{business.name}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                      <span>{business.locality}</span>
                      <Distance distanceM={business.distanceM} />
                    </div>
                  </div>
                </Link>
                <Link to={`/b/${business.slug}?tab=reviews`} className="product-review-link control-focus">
                  <span className="sr-only">{business.name} reviews: </span>
                  <Rating rating={business.rating} reviewCount={business.reviewCount} />
                </Link>
              </div>
            )}
            <FulfilmentInfo
              deliveryAvailable={product.deliveryAvailable}
              pickupAvailable={product.pickupAvailable}
              deliveryTime={product.deliveryTime}
            />
            {marketplaceQuotes && business && !isOwner && (product.pickupAvailable || product.deliveryAvailable) && (
              <div className="mt-3 grid gap-2 rounded-card bg-lavender p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <CalendarClock size={18} aria-hidden="true" className="shrink-0 text-primary" />
                  Need it by a certain date?
                </p>
                <Button variant="secondary" className="w-full" onClick={() => setQuoteOpen(true)}>Request a quote</Button>
              </div>
            )}
          </section>

          {/* Product Details List (key-values) */}
          <ProductDetailsList details={product.details} />

          {/* Description */}
          {product.description && (
            <section>
              <h2 className="section-heading mb-2">
                About this product
              </h2>
              <p className="text-sm text-body leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </section>
          )}
        </div>

        <footer className="detail-contact marketplace-contact" aria-label="Contact seller">
          <p className="contact-heading section-heading">Contact seller</p>
          {!isOwner && (
            <Button
              size="md"
              className="w-full"
              onClick={handleEnquiryClick}
            >
              <MessageCircle size={18} aria-hidden="true" />
              {existingThreadId ? 'Open conversation' : 'Ask seller'}
            </Button>
          )}
          <ContactButtons
            onContact={handleContact}
            loadingChannel={pendingChannel}
            disabled={!contactReady}
            whatsappVariant={isOwner ? 'primary' : 'secondary'}
          />
        </footer>
      </main>

      {marketplaceQuotes && quoteOpen && !isOwner && (
        <Suspense fallback={null}>
          <QuoteRequestSheet key={product.id} product={product} onClose={() => setQuoteOpen(false)} />
        </Suspense>
      )}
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
