import { useState } from 'react';
import { PRICE_BANDS, priceRangeLabel } from '../../lib/priceRange';
import { marketplaceQuotes } from '../../lib/quotePreview.js';
import { addCalendarDays, todayInIndia } from '../../lib/marketplaceQuotes.js';
import Input from '../../components/ui/Input.jsx';
import Sheet from '../../components/ui/Sheet';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import Select from '../../components/ui/Select';
import Switch from '../../components/ui/Switch';
import { useCategories } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';

/**
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   tab: 'products' | 'businesses',
 *   filters: { category: string, availableToday: boolean, sort: string, price: string, readyBy?: string },
 *   onChange: (filters: { category: string, availableToday: boolean, sort: string, price: string, readyBy?: string }, origin?: DOMRect) => void,
 *   onReset?: () => void
 * }} props
 */
export default function SearchFiltersSheet({ open, onClose, tab, filters, onChange, onReset }) {
  const {
    data: categories = [],
    isPending: isCategoriesPending,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const origin = useSearchOrigin();

  const [localCategory, setLocalCategory] = useState(filters.category);
  const [localAvailableToday, setLocalAvailableToday] = useState(filters.availableToday);
  const [localSort, setLocalSort] = useState(filters.sort);
  const [localPrice, setLocalPrice] = useState(filters.price);
  const [localReadyBy, setLocalReadyBy] = useState(filters.readyBy ?? '');
  const today = todayInIndia();
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setLocalCategory(filters.category);
      setLocalAvailableToday(filters.availableToday);
      setLocalSort(filters.sort);
      setLocalPrice(filters.price);
      setLocalReadyBy(filters.readyBy ?? '');
    }
  }

  // Group categories into parent-child for the Select dropdown
  const topLevel = categories.filter(c => !c.parentSlug).sort((a, b) => a.sortOrder - b.sortOrder);
  const options = [];
  topLevel.forEach(cat => {
    options.push({ value: cat.slug, label: cat.name });
    const children = categories.filter(c => c.parentSlug === cat.slug).sort((a, b) => a.sortOrder - b.sortOrder);
    children.forEach(child => {
      options.push({ value: child.slug, label: `\u00A0\u00A0\u00A0\u00A0${child.name}` });
    });
  });

  function handleSubmit(e) {
    e.preventDefault();
    onChange({
      category: localCategory,
      availableToday: localAvailableToday,
      sort: localSort,
      ...(marketplaceQuotes && tab === 'products' ? { readyBy: localReadyBy } : {}),
      price: tab === 'products' ? localPrice : ''
    }, e.nativeEvent.submitter?.getBoundingClientRect());
    onClose();
  }

  function handleReset() {
    setLocalCategory('');
    setLocalAvailableToday(false);
    setLocalSort('');
    setLocalPrice('');
    setLocalReadyBy('');
    if (onReset) onReset();
    else onChange({ category: '', availableToday: false, sort: '', price: '' });
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filters"
      footer={!isCategoriesPending && !isCategoriesError && (
        <div className="shrink-0 border-t border-border p-screen">
          <Button type="submit" form="filters-form" className="w-full">
            Apply filters
          </Button>
        </div>
      )}
    >
      <div className="flex justify-end border-b border-border px-screen">
        <Button variant="ghost" onClick={handleReset}>Reset</Button>
      </div>

      {isCategoriesPending ? (
        <div aria-busy="true" className="flex flex-1 flex-col gap-6 px-screen py-6">
          <span className="block h-10 w-full rounded-btn bg-border motion-safe:animate-pulse" />
          <span className="block h-11 w-full rounded-btn bg-border motion-safe:animate-pulse" />
          <span className="block h-10 w-full rounded-btn bg-border motion-safe:animate-pulse" />
        </div>
      ) : isCategoriesError ? (
        <ErrorState message="We couldn't load filter categories." onRetry={() => refetchCategories()} />
      ) : (
        <div className="px-screen py-6">
      <form id="filters-form" onSubmit={handleSubmit} className="marketplace-filter-form flex flex-col gap-8">
            <Select
              id="category"
              name="category"
              label="Category"
              value={localCategory}
              onChange={e => setLocalCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {localCategory === 'food' && <option hidden value="food">Current category</option>}
              {options.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>

            <div className="flex min-h-11 items-center">
              <Switch
                id="availableToday"
                name="availableToday"
                label="Available today"
                checked={localAvailableToday}
                onChange={setLocalAvailableToday}
              />
            </div>

            {marketplaceQuotes && tab === 'products' && (
              <Input id="ready-by-filter" label="Ready by" type="date" min={today} max={addCalendarDays(today, 365)}
                value={localReadyBy} onChange={(event) => setLocalReadyBy(event.target.value)}
                hint="Estimates include seller days off and cutoffs. Confirm the timing with the seller." />
            )}

            <Select
              id="sort"
              name="sort"
              label="Sort by"
              value={localSort}
              onChange={e => setLocalSort(e.target.value)}
            >
              <option value="">Recommended</option>
              <option value="newest">Newest</option>
              {origin ? (
                <option value="distance">Nearest</option>
              ) : (
                <option value="distance" disabled>Nearest (Set your location)</option>
              )}
              {tab === 'businesses' && <option value="rating">Top rated</option>}
              {tab === 'products' && (
                <>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </>
              )}
            </Select>

            {tab === 'products' && (
              <Select
                id="price"
                name="price"
                label="Price range"
                value={localPrice}
                onChange={e => setLocalPrice(e.target.value)}
              >
                <option value="">Any price</option>
                {PRICE_BANDS.map(([price, label]) => <option key={price} value={price}>{label}</option>)}
                {localPrice && !PRICE_BANDS.some(([price]) => price === localPrice) && (
                  <option value={localPrice}>{priceRangeLabel(localPrice)}</option>
                )}
              </Select>
            )}
          </form>
        </div>
      )}
    </Sheet>
  );
}
