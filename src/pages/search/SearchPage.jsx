import DistanceScope from '../../components/DistanceScope';
import { distanceScope } from '../../lib/distanceScope';
import { useRef, useLayoutEffect, useState, useEffect, useMemo, useId } from 'react';
import { useSearchParams } from 'react-router-dom';
import useAppBack from '../../lib/useAppBack';
import { marketplaceQuotes } from '../../lib/quotePreview.js';
import { validReadyBy } from '../../lib/marketplaceQuotes.js';
import { parsePriceRange } from '../../lib/priceRange';
import SearchHeader from './SearchHeader';
import ReadyByPicker from './ReadyByPicker.jsx';
import SearchRefinements from './SearchRefinements';
import useSearchReturn from './useSearchReturn';
import useSearchLocationScope from './useSearchLocationScope.js';
import marketplaceStyles from '../../styles/search-shell.css?inline';
import SearchResults from './SearchResults';
import SearchFiltersSheet from './SearchFiltersSheet';
import RecentSearches from './RecentSearches';
import { useInfiniteProductSearch, useInfiniteBusinessSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import { readJSON, writeJSON } from '../../lib/storage';
const STORAGE_KEY = 'tibu.recentSearches';
export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const goBack = useAppBack('/');
  const origin = useSearchOrigin();
  const tabsId = useId();
  const q = (searchParams.get('q') || '').trim();
  const requestedTab = searchParams.get('tab');
  const tab = requestedTab === 'businesses' ? 'businesses' : 'products';
  const category = searchParams.get('cat') || '';
  const availableToday = searchParams.get('today') === '1';
  const sortParam = searchParams.get('sort') || undefined;
  const price = searchParams.get('price') || '';
  const { price: searchPrice = '', minPrice, maxPrice } = parsePriceRange(tab === 'products' ? price : '');
  const readyBy = marketplaceQuotes && tab === 'products' ? validReadyBy(searchParams.get('readyBy') ?? '') : '';
  const scope = distanceScope(searchParams.get('scope'), origin);
  const cityWide = scope.radiusKm === null;
  useSearchLocationScope(origin, searchParams.has('scope'), setSearchParams);
  const [localQ, setLocalQ] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const [pushedQ, setPushedQ] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  if (q !== prevQ) {
    setPrevQ(q);
    if (q !== pushedQ) {
      setPushedQ(q);
      setLocalQ(q);
    }
  }
  useEffect(() => {
    const handler = setTimeout(() => {
      const typed = localQ.trim();
      if (typed !== q) {
        setPushedQ(typed);
        const next = new URLSearchParams(searchParams);
        if (typed) next.set('q', typed);
        else next.delete('q');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [localQ, q, searchParams, setSearchParams]);
  const validSort = useMemo(() => {
    if (!sortParam) return undefined;
    if (sortParam === 'distance' && !origin) return undefined;
    const allowed = tab === 'businesses'
      ? ['distance', 'newest', 'rating']
      : ['distance', 'newest', 'price_asc', 'price_desc'];
    return allowed.includes(sortParam) ? sortParam : undefined;
  }, [sortParam, origin, tab]);
  const productSort = tab === 'products' ? validSort : undefined;
  const businessSort = tab === 'businesses' ? validSort : undefined;
  const browsingTab = requestedTab === 'products' || requestedTab === 'businesses';
  const isSearching = !!(q || category || availableToday || validSort || searchPrice || readyBy || scope.radiusKm !== undefined || browsingTab);
  const productSearch = useInfiniteProductSearch({
    q: q || undefined,
    category: category || undefined,
    availableToday,
    ...scope,
    ...(readyBy ? { readyBy } : {}),
    ...(productSort ? { sort: productSort } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    limit: 20
  }, { enabled: isSearching });
  const businessSearch = useInfiniteBusinessSearch({
    q: q || undefined,
    category: category || undefined,
    availableToday,
    ...scope,
    ...(businessSort ? { sort: businessSort } : {}),
    limit: 20
  }, { enabled: isSearching });
  const query = tab === 'products' ? productSearch : businessSearch;
  const autoFocus = useSearchReturn(isSearching);
  function saveRecent(text) {
    const term = text.trim();
    if (term.length < 2) return;
    const recent = readJSON(STORAGE_KEY, []);
    const filtered = recent.filter((s) => s.toLowerCase() !== term.toLowerCase());
    filtered.unshift(term);
    writeJSON(STORAGE_KEY, filtered.slice(0, 8));
  }
  function handleTabChange(newTab) {
    if (newTab === tab) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', newTab);
    const currentSort = next.get('sort');
    if (newTab === 'businesses' && (currentSort === 'price_asc' || currentSort === 'price_desc')) {
      next.delete('sort');
    } else if (newTab === 'products' && currentSort === 'rating') {
      next.delete('sort');
    }
    if (newTab === 'businesses') {
      next.delete('price');
      next.delete('readyBy');
    }
    setSearchParams(next, { replace: true });
  }
  const filterOrigin = useRef(null);
  useLayoutEffect(() => {
    const from = filterOrigin.current;
    filterOrigin.current = null;
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const chip = document.querySelector('.search-toolbar [data-filter="' + from.param + '"]');
    if (!chip) return;
    const box = chip.getBoundingClientRect();
    if (box.left < 0 || box.right > innerWidth) return;
    const dx = Math.max(-12, Math.min(12, (from.x - box.left) / 12));
    const dy = Math.sign(from.y - box.top) * 6;
    chip.animate?.([
      { transform: `translate(${dx}px,${dy}px) scale(.96)`, opacity: .6 },
      { transform: 'none', opacity: 1 },
    ], { duration: 200, easing: getComputedStyle(chip).getPropertyValue('--ease-ui').trim() || 'ease-out' });
  }, [searchParams]);

  function handleFilterChange(filters, rect) {
    const next = new URLSearchParams(searchParams);
    if (filters.category) next.set('cat', filters.category); else next.delete('cat');
    if (filters.availableToday) next.set('today', '1'); else next.delete('today');
    if (filters.sort) next.set('sort', filters.sort); else next.delete('sort');
    if (filters.price && tab === 'products') next.set('price', filters.price); else next.delete('price');
    if (marketplaceQuotes && filters.readyBy && tab === 'products') next.set('readyBy', filters.readyBy); else next.delete('readyBy');
    const param = ['cat', 'today', 'sort', 'price', 'readyBy'].find(k => next.has(k) && next.get(k) !== searchParams.get(k));
    if (rect && param) filterOrigin.current = { param, x: rect.left + rect.width / 2, y: rect.top };
    setSearchParams(next, { replace: true });
  }
  function handleResetFilters() {
    const next = new URLSearchParams(searchParams);
    next.delete('cat');
    next.delete('today');
    next.delete('sort');
    next.delete('price');
    next.delete('scope');
    next.delete('readyBy');
    setSearchParams(next, { replace: true });
  }
  function updateParam(param, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(param, value); else next.delete(param);
    setSearchParams(next, { replace: true });
  }
  function handleClearQuery() {
    setLocalQ('');
    setPushedQ('');
    updateParam('q');
  }
  function handleSearchInputSelect(selectedQ) {
    setLocalQ(selectedQ);
    setPushedQ(selectedQ);
    const next = new URLSearchParams(searchParams);
    if (selectedQ) next.set('q', selectedQ); else next.delete('q');
    setSearchParams(next, { replace: true });
  }
  let filterCount = 0;
  if (category) filterCount++;
  if (availableToday) filterCount++;
  if (validSort) filterCount++;
  if (searchPrice) filterCount++;
  if (scope.radiusKm !== undefined) filterCount++;
  if (readyBy) filterCount++;
  const items = useMemo(() => query.data?.pages.flat() || [], [query.data]);
  function getCountLabel(query) {
    if (query.isPending || query.isError) return '';
    const arr = query.data?.pages.flat() || [];
    return query.hasNextPage ? ` (${arr.length}+)` : ` (${arr.length})`;
  }
  return (
    <main className="marketplace-search flex flex-col min-h-screen pb-4">
      <style href="tibu-search-marketplace" precedence="default">{marketplaceStyles}</style>
      <SearchHeader
        value={localQ}
        onValueChange={setLocalQ}
        onEnter={() => {
          saveRecent(localQ);
          if (localQ.trim() !== q) handleSearchInputSelect(localQ.trim());
        }}
        onClear={handleClearQuery}
        autoFocus={autoFocus}
        readyPicker={marketplaceQuotes && tab === 'products' && <ReadyByPicker date={readyBy} onChange={(date) => updateParam('readyBy', date)} />}
        refinements={filterCount > 0 && (
          <SearchRefinements
            category={category} availableToday={availableToday} price={searchPrice} readyBy={readyBy}
            sort={validSort} cityWide={cityWide} onRemove={updateParam} onReset={handleResetFilters}
          />
        )}
        onBack={goBack}
        onOpenFilters={() => setFiltersOpen(true)}
        filterCount={filterCount}
        tabs={isSearching ? {
          id: tabsId,
          value: tab,
          onChange: handleTabChange,
          items: [
            { value: 'products', label: `Products${getCountLabel(productSearch)}` },
            { value: 'businesses', label: `Businesses${getCountLabel(businessSearch)}` }
          ],
        } : undefined}
      />
      <DistanceScope />
      <div className="flex-1 flex flex-col" {...(isSearching ? {
        role: 'tabpanel', id: `${tabsId}-panel-${tab}`, 'aria-labelledby': `${tabsId}-tab-${tab}`, tabIndex: 0,
      } : {})}>
        {!isSearching ? (
          <RecentSearches onSelect={handleSearchInputSelect} />
        ) : (
          <SearchResults
            tab={tab}
            query={query}
            items={items}
            q={q}
            filterCount={filterCount}
            onResetFilters={handleResetFilters}
            onBrowseAllAreas={origin && !cityWide ? () => updateParam('scope', 'city') : undefined}
            onClearQuery={handleClearQuery}
            onOpenResult={() => saveRecent(q)}
          />
        )}
      </div>
      <SearchFiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        tab={tab}
        filters={{ category, availableToday, readyBy, sort: validSort || '', price: searchPrice }}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />
    </main>
  );
}
