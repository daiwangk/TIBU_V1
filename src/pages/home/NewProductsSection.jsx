import { Store } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import SaveButton from '../../components/SaveButton';
import { useProductSearch } from '../../queries/catalog';
import HomeSection from './HomeSection';
import ProductRowSkeleton from './ProductRowSkeleton';

// radiusKm: null keeps this row city-wide while still returning distances (DECISIONS D30);
const PARAMS = { sort: 'newest', limit: 8 };

/** "New products" row. */
export default function NewProductsSection() {
  const query = useProductSearch(PARAMS);

  return (
    <HomeSection
      title="New products"
      className="home-new-products"
      viewAllTo="/search?tab=products&sort=newest"
      query={query}
      skeleton={<ProductRowSkeleton />}
      errorMessage="We couldn't load new products."
      empty={{
        icon: <Store size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'No new products yet',
      }}
      renderItem={(p, index) => (
        <ProductCard
          key={p.id}
          product={p}
          eager={index === 0}
          action={<SaveButton kind="product" id={p.id} overlay />}
        />
      )}
    />
  );
}
