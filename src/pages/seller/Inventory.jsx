import { useState } from 'react';
import EmptyState from '../../components/ui/EmptyState';
import SellerProductRow from './SellerProductRow';

const filters = {
  All: () => true,
  Shown: product => product.isActive,
  Hidden: product => !product.isActive,
  'Needs a photo': product => !product.images.length,
};

/** Search the seller's own inventory without changing public search. */
export default function Inventory({ products, business }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const query = search.trim().toLowerCase();
  const matches = products.filter(p => filters[filter](p) && p.name.toLowerCase().includes(query));
  return (
    <section aria-label="Inventory" className="flex flex-col gap-4">
      <input type="search" aria-label="Search your products" placeholder="Search your products"
        className="control-focus min-h-12 rounded-card border border-border bg-surface px-4"
        value={search} onChange={e => setSearch(e.target.value)} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter products">
        {Object.entries(filters).map(([label, include]) => (
          <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)}
            className="control-focus min-h-11 rounded-full border border-border bg-surface px-4 text-sm font-bold text-primary aria-pressed:bg-primary aria-pressed:text-primary-fg">
            {label} · {products.filter(include).length}
          </button>
        ))}
      </div>
      <p className="text-sm text-body" role="status">{matches.length} of {products.length} products</p>
      {matches.length ? (
        <ul className="grid items-start gap-4 md:grid-cols-2">
          {matches.map(product => <SellerProductRow key={product.id} product={product} business={business} />)}
        </ul>
      ) : (
        <EmptyState title="No matching products" text="Try a different name or show all your listings."
          action={{ label: 'Clear filters', onClick: () => { setSearch(''); setFilter('All'); } }} />
      )}
    </section>
  );
}
