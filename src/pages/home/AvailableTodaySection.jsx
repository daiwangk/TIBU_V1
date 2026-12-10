import { CalendarCheck } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import SaveButton from '../../components/SaveButton';
import { useProductSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import HomeSection from './HomeSection';
import ProductRowSkeleton from './ProductRowSkeleton';

const PARAMS = { availableToday: true, limit: 8 };

/** "Available today" row. */
export default function AvailableTodaySection() {
  const origin = useSearchOrigin();
  const query = useProductSearch({ ...PARAMS, sort: origin ? 'distance' : 'newest' });

  return (
    <HomeSection
      title="Available today"
      icon={<CalendarCheck size={20} strokeWidth={1.75} />}
      subtitle="Ready today"
      viewAllTo={`/search?tab=products&today=1&sort=${origin ? 'distance' : 'newest'}`}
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
          action={<SaveButton kind="product" id={p.id} overlay />}
        />
      )}
    />
  );
}
