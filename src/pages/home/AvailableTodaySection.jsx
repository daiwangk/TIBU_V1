import { CalendarCheck } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import SaveButton from '../../components/SaveButton';
import HomeSection from './HomeSection';

export default function AvailableTodaySection({ query, viewAllTo }) {
  if (!query.isSuccess || !query.data.length) return null;

  return (
    <HomeSection
      title="Available today"
      icon={<CalendarCheck size={20} strokeWidth={1.75} />}
      subtitle="Ready today"
      viewAllTo={viewAllTo}
      query={query}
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
