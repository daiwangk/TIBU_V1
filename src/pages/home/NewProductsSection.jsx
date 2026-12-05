import { PackageOpen, ShoppingBag } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import SaveButton from '../../components/SaveButton';
import { useProductSearch } from '../../queries/catalog';
import HomeSection from './HomeSection';
import HomeCardImageFallback from './HomeCardImageFallback';
import ProductRowSkeleton from './ProductRowSkeleton';

// radiusKm: null keeps this row city-wide while still returning distances (DECISIONS D30);
// `near` defaults to the stored origin, so distances appear once a location is set.
const PARAMS = { sort: 'newest', limit: 8, radiusKm: null };

/** "New products" row. */
export default function NewProductsSection() {
  const query = useProductSearch(PARAMS);

  return (
    <HomeSection
      title="New products"
      icon={<ShoppingBag size={20} strokeWidth={1.75} />}
      subtitle="Just listed"
      viewAllTo="/search?tab=products&sort=newest&scope=city"
      query={query}
      skeleton={<ProductRowSkeleton />}
      errorMessage="We couldn't load new products."
      empty={{
        icon: <PackageOpen size={28} strokeWidth={1.75} aria-hidden="true" />,
        title: 'No new products yet',
        text: 'Browse more finds from local sellers.',
        action: { label: 'Search products', to: '/search?tab=products' },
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
