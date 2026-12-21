import { Store } from 'lucide-react';
import BusinessCard from '../../components/BusinessCard';
import SaveButton from '../../components/SaveButton';
import { useBusinessSearch } from '../../queries/catalog';
import HomeSection from './HomeSection';
import BusinessRowSkeleton from './BusinessRowSkeleton';

// radiusKm: null keeps this row city-wide while still returning distances (DECISIONS D30);
const PARAMS = { sort: 'newest', limit: 8 };

/** "New businesses" row. */
export default function NewBusinessesSection() {
  const query = useBusinessSearch(PARAMS);

  return (
    <HomeSection kind="businesses"
      title="New businesses"
      viewAllTo="/search?tab=businesses&sort=newest"
      query={query}
      skeleton={<BusinessRowSkeleton />}
      errorMessage="We couldn't load new businesses."
      empty={{
        icon: <Store size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'No new businesses yet',
      }}
      renderItem={(b, index) => (
        <BusinessCard
          key={b.id}
          business={b}
          eager={index === 0}
          action={<SaveButton kind="business" id={b.id} />}
        />
      )}
    />
  );
}
