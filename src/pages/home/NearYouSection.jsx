import { MapPin } from 'lucide-react';
import BusinessCard from '../../components/BusinessCard';
import SaveButton from '../../components/SaveButton';
import { useBusinessSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import HomeSection from './HomeSection';
import HomeCardImageFallback from './HomeCardImageFallback';
import BusinessRowSkeleton from './BusinessRowSkeleton';

// Default radius (15 km) applies — this row is about what is genuinely close. The "Within 15 km" subtitle
// matches CONTRACT §radiusKm (SQL default 15) and the mock's DEFAULT_RADIUS_KM; change both together.
const PARAMS = { sort: 'distance', limit: 8 };

/** "Near you" row — only rendered once a location is set. */
export default function NearYouSection() {
  const origin = useSearchOrigin();
  const query = useBusinessSearch(PARAMS, { enabled: !!origin });

  if (!origin) return null;

  return (
    <HomeSection kind="businesses"
      title="Near you"
      icon={<MapPin size={20} strokeWidth={1.75} />}
      subtitle="Within 15 km"
      viewAllTo="/search?tab=businesses&sort=distance"
      query={query}
      skeleton={<BusinessRowSkeleton />}
      errorMessage="We couldn't load businesses near you."
      empty={{
        icon: <MapPin size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'Nothing near you yet — more shops are joining.',
        text: 'Browse all of Mumbai below.',
        action: { label: 'Explore Tibu', to: '/search' },
      }}
      renderItem={(b) => (
        <BusinessCard
          key={b.id}
          business={b}
          imageFallback={<HomeCardImageFallback categorySlug={b.categorySlug} />}
          action={<SaveButton kind="business" id={b.id} />}
        />
      )}
    />
  );
}
