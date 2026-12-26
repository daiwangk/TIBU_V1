import ResultGrid from '../../components/ResultGrid';
import { useSearchParams } from 'react-router-dom';
import ResultSave from '../../components/ResultSave';
import { PackageX } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import ProductCard from '../../components/ProductCard';

/**
 * @param {{ products: import('../../services/contract').ProductSummary[] }} props
 */
export default function ProductsTab({ products }) {
  const [params, update] = useSearchParams();
  const term = params.get('find') ?? '';
  const matches = products?.filter(p => p.name.toLocaleLowerCase('en-IN').includes(term.trim().toLocaleLowerCase('en-IN')));
  function search(value) {
    const next = new URLSearchParams(params);
    if (value) next.set('find', value);
    else next.delete('find');
    update(next, { replace: true, preventScrollReset: true });
  }
  if (!products || products.length === 0) {
    return (
      <div className="pt-8">
        <EmptyState
          className="marketplace-empty"
          icon={<PackageX size={32} aria-hidden="true" />}
          title="No products yet"
          text="This business hasn't added any products to their catalog."
        />
      </div>
    );
  }

  return (
    <>
      <input className="shop-query control-focus" type="search" aria-label="Search this shop" placeholder="Search this shop" value={term} onChange={e => search(e.target.value)} />
      {!matches.length && <EmptyState title="No matching products" action={{ label: 'Clear search', onClick: () => search('') }} />}
    <ResultGrid className="discovery-products pt-4 pb-8">
      {matches.map((p) => (
        <ProductCard key={p.id} product={p} variant="grid" action={<ResultSave kind="product" id={p.id} overlay />} />
      ))}
    </ResultGrid>
    </>
  );
}
