import StateArt from '../../components/decor/StateArt';
import ReportButton from '../grievance/ReportButton';
import useRouteTitle from '../../layouts/useRouteTitle';
import { MessageCircle, Share2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useBusiness } from '../../queries/catalog';
import { useTrackView } from '../../queries/activity.js';
import { useContactAction } from '../../queries/contact.js';
import { useMyThread } from '../../queries/enquiries.js';
import { useMyBusiness } from '../../queries/seller.js';
import Button from '../../components/ui/Button';
import ContactButtons from '../../components/ContactButtons';
import EmptyState from '../../components/ui/EmptyState';
import EnquirySheet from '../../components/EnquirySheet';
import ErrorState from '../../components/ui/ErrorState';
import IconButton from '../../components/ui/IconButton';
import PageHeader from '../../components/ui/PageHeader';
import SaveButton from '../../components/SaveButton';
import Tabs from '../../components/ui/Tabs';
import BusinessSkeleton from './BusinessSkeleton';
import BusinessHeader from './BusinessHeader';
import ProductsTab from './ProductsTab';
import VideosTab from './VideosTab';
import ReviewsTab from './ReviewsTab';
import MarketplaceStyles from '../../components/MarketplaceStyles';

export default function BusinessPage() {
  const { slug } = useParams();
  const tabsId = useId();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const rawTab = searchParams.get('tab');
  const validTabs = ['products', 'videos', 'reviews'];
  const activeTab = validTabs.includes(rawTab) ? rawTab : 'products';

  const { data: business, isLoading, isError, error, refetch } = useBusiness(slug);
  useRouteTitle(business?.name);
  // slug is the local id (for guest localStorage); business.id is the UUID (for the RPC).
  useTrackView('business', slug, { enabled: !!business, serverId: business?.id });
  const { start: startContact, pendingChannel, ready: contactReady } = useContactAction();
  const { data: myBusiness } = useMyBusiness();
  const { data: existingThreadId } = useMyThread(business?.id);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const isOwner = Boolean(myBusiness?.id && business?.id && myBusiness.id === business.id);

  function handleEnquiryClick() {
    if (existingThreadId) {
      navigate(`/enquiries/${encodeURIComponent(existingThreadId)}`);
      return;
    }
    setEnquiryOpen(true);
  }

  if (isLoading) {
    return <BusinessSkeleton />;
  }

  if (isError) {
    return (
      <main className="min-h-svh bg-bg">
        <PageHeader title="Business" fallbackTo="/" />
        <ErrorState illustration={<StateArt kind="error" />} error={error} onRetry={() => refetch()} />
      </main>
    );
  }

  if (!business) {
    return (
      <main className="min-h-svh bg-bg">
        <PageHeader title="Business" fallbackTo="/" />
        <EmptyState
          illustration={<StateArt kind="missing" />}
          title="This business isn't available"
          text="The business you're looking for might have been removed or is no longer listed."
          action={{
            label: 'Back to Home',
            onClick: () => navigate('/'),
          }}
        />
      </main>
    );
  }

  function handleShare() {
    if (navigator.share) {
      navigator
        .share({
          title: business.name,
          text: `Check out ${business.name} on Tibu!`,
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
    startContact(channel, { business });
  }

  function handleTabChange(value) {
    setSearchParams({ tab: value }, { replace: true });
  }

  const headerActions = (
    <>
      <ReportButton key={business.id} targetType="business" targetId={business.id} />
      <SaveButton kind="business" id={business.id} />
      <IconButton label="Share" onClick={handleShare}>
        <Share2 size={20} aria-hidden="true" />
      </IconButton>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={business.name} titleAs="p" fallbackTo="/" actions={headerActions} />

      <main className="business-detail">
        <MarketplaceStyles />
        <BusinessHeader business={business} />

        <div data-sticky-header className="business-tabs route-sticky route-sticky-tabs z-10 bg-surface">
          <Tabs
            id={tabsId}
            label="Shop content"
            value={activeTab}
            onChange={handleTabChange}
            items={[
              { value: 'products', label: 'Products' },
              { value: 'videos', label: 'Videos' },
              { value: 'reviews', label: 'Reviews' },
            ]}
          />
        </div>

        <div className="business-panel detail-end marketplace-results px-screen" role="tabpanel" id={`${tabsId}-panel-${activeTab}`} aria-labelledby={`${tabsId}-tab-${activeTab}`} tabIndex={0}>
          {activeTab === 'products' && <ProductsTab products={business.products} />}
          {activeTab === 'videos' && <VideosTab videos={business.videos} />}
          {activeTab === 'reviews' && <ReviewsTab business={business} />}
        </div>
        <footer className="detail-contact marketplace-contact" aria-label="Contact seller">
          <p className="contact-heading section-heading">Contact seller</p>
          <ContactButtons onContact={handleContact} loadingChannel={pendingChannel} disabled={!contactReady} />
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
        </footer>
      </main>

      {business && !isOwner && (
        <EnquirySheet
          open={enquiryOpen}
          onClose={() => setEnquiryOpen(false)}
          business={{ id: business.id, name: business.name, slug: business.slug }}
        />
      )}
    </div>
  );
}
