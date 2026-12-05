import { Store } from 'lucide-react';
import BusinessCard from '../../components/BusinessCard';
import SaveButton from '../../components/SaveButton';
import { useBusinessSearch } from '../../queries/catalog';
import HomeSection from './HomeSection';
import HomeCardImageFallback from './HomeCardImageFallback';
import BusinessRowSkeleton from './BusinessRowSkeleton';

// radiusKm: null keeps this row city-wide while still returning distances (DECISIONS D30);
// `near` defaults to the stored origin, so distances appear once a location is set.
const PARAMS = { sort: 'newest', limit: 8, radiusKm: null };

/** "New businesses" row. */
export default function NewBusinessesSection() {
  const query = useBusinessSearch(PARAMS);

  return (
    <HomeSection kind="businesses"
      title="New businesses"
      icon={<Store size={20} strokeWidth={1.75} />}
      subtitle="Fresh on Tibu"
      viewAllTo="/search?tab=businesses&sort=newest&scope=city"
      query={query}
      skeleton={<BusinessRowSkeleton />}
      errorMessage="We couldn't load new businesses."
      empty={{
        icon: <Store size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'No new businesses yet',
        text: 'Meet the local shops already on Tibu.',
        action: { label: 'Explore Tibu', to: '/search' },
      }}
      renderItem={(b, index) => (
        <BusinessCard
          key={b.id}
          business={b}
          imageFallback={<HomeCardImageFallback categorySlug={b.categorySlug} />}
          eager={index === 0}
          action={<SaveButton kind="business" id={b.id} />}
        />
      )}
    />
  );
}
