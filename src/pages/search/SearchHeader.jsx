import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import Tabs from '../../components/ui/Tabs';
import IconButton from '../../components/ui/IconButton';
import LocationChip from '../../components/LocationChip';
import SearchField from '../../components/SearchField';

/**
 * Sticky Search header: back, search pill (with clear + filters), location chip and result tabs.
 * Presentational only — SearchPage owns the query state, URL params and every handler.
 *
 * @param {{
 *   value: string,
 *   onValueChange: (value: string) => void,
 *   onEnter: () => void,
 *   onClear: () => void,
 *   onBack: () => void,
 *   onOpenFilters: () => void,
 *   filterCount: number,
 *   autoFocus?: boolean,
 *   refinements?: React.ReactNode,
 *   readyPicker?: React.ReactNode,
 *   tabs?: { id: string, value: string, onChange: (value: string) => void, items: Array<{ value: string, label: string }> },
 * }} props
 */
export default function SearchHeader({ value, onValueChange, onEnter, onClear, onBack, onOpenFilters, filterCount, tabs, autoFocus, refinements, readyPicker }) {
  const header = useRef(null);
  useLayoutEffect(() => {
    const root = header.current;
    const row = root.querySelector('.search-scope');
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--scope-size', row.offsetHeight + 'px');
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  return (
    <header ref={header} data-sticky-header className="marketplace-filters route-sticky z-30 flex flex-col border-b border-border px-screen pt-4 pb-2">
      <h1 className="sr-only">Search</h1>
      <div className="search-toolbar flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <IconButton label="Go back" onClick={onBack} className="-ml-2">
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>

          <SearchField
            className="flex-1"
            label="Search products and businesses"
            autoFocus={autoFocus}
            enterKeyHint="search"
            placeholder="Search products or shops"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) onEnter();
              if (e.key === 'Escape') {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            onClear={onClear}
            trailing={
              <button
                type="button"
                onClick={onOpenFilters}
                aria-label={filterCount > 0 ? `Open filters, ${filterCount} active` : 'Open filters'}
                className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <SlidersHorizontal size={20} strokeWidth={1.75} aria-hidden="true" />
                {filterCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-fg">
                    {filterCount}
                  </span>
                )}
              </button>
            }
          />
        </div>

        <div className="search-scope -mt-1 flex flex-wrap items-center justify-between gap-2">
          <LocationChip />
          {readyPicker}
        </div>

        {refinements}
        {tabs && <Tabs id={tabs.id} label="Search results" value={tabs.value} onChange={tabs.onChange} items={tabs.items} className="marketplace-tabs" />}
      </div>
    </header>
  );
}
