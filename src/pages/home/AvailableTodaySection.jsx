import { CalendarCheck } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import SaveButton from '../../components/SaveButton';
import { useProductSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import HomeSection from './HomeSection';
import HomeCardImageFallback from './HomeCardImageFallback';
import ProductRowSkeleton from './ProductRowSkeleton';

// radiusKm: null keeps this row city-wide while still returning distances (DECISIONS D30).
// `near` defaults to the stored origin; nearest first once a location is set.
const PARAMS = { availableToday: true, limit: 8, radiusKm: null };

/** "Available today" row. */
export default function AvailableTodaySection() {
  const origin = useSearchOrigin();
  const query = useProductSearch({ ...PARAMS, sort: origin ? 'distance' : 'newest' });

  return (
    <HomeSection
      title="Available today"
      icon={<CalendarCheck size={20} strokeWidth={1.75} />}
      subtitle="Ready today"
      viewAllTo={`/search?tab=products&today=1&scope=city&sort=${origin ? 'distance' : 'newest'}`}
      query={query}
      skeleton={<ProductRowSkeleton />}
      errorMessage="We couldn't load today's products."
      empty={{
        icon: <CalendarCheck size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'Nothing marked for today yet',
        text: 'See what else local sellers have made.',
        action: { label: 'Browse products', to: '/search?tab=products' },
      }}
      renderItem={(p) => (
        <ProductCard
          key={p.id}
          product={p}
          imageFallback={<HomeCardImageFallback categorySlug={p.categorySlug} />}
          action={<SaveButton kind="product" id={p.id} overlay />}
        />
      )}
    />
  );
}
