import { X } from 'lucide-react';
import { displayQuoteDate } from '../../lib/marketplaceQuotes.js';
import { priceRangeLabel } from '../../lib/priceRange';
import { useCategories } from '../../queries/catalog';

const SORTS = {
  distance: 'Nearest first',
  newest: 'Newest first',
  rating: 'Highest rated',
  price_asc: 'Lowest price first',
  price_desc: 'Highest price first',
};

export default function SearchRefinements({ category, availableToday, price, readyBy, sort, cityWide, onRemove, onReset }) {
  const { data: categories = [] } = useCategories();
  const active = [
    category && ['cat', categories.find(({ slug }) => slug === category)?.name ?? 'Category'],
    availableToday && ['today', 'Available today'],
    readyBy && ['readyBy', `Ready by ${displayQuoteDate(readyBy)}`],
    price && ['price', priceRangeLabel(price)],
    sort && ['sort', SORTS[sort]],
    cityWide && ['scope', 'All areas'],
  ].filter(Boolean);

  if (active.length === 0) return null;

  return (
    <ul aria-label="Active search filters" className="flex flex-wrap items-center gap-2 pt-1">
      {active.map(([param, label]) => (
        <li key={param} data-filter={param}>
          <button
            type="button"
            aria-label={`Remove ${label} filter`}
            onClick={() => onRemove(param)}
            className="control-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-lavender px-3 text-sm font-semibold text-ink hover:bg-mint"
          >
            {label}
            <X aria-hidden="true" size={15} />
          </button>
        </li>
      ))}
      {active.length > 1 && (
        <li>
          <button type="button" onClick={onReset} className="control-focus min-h-11 rounded-full px-3 text-sm font-semibold text-primary underline">
            Clear all
          </button>
        </li>
      )}
    </ul>
  );
}
