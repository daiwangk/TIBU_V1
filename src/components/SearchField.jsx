import { Search, X } from 'lucide-react';

/**
 * Presentational search pill: magnifier, 16px text (no iOS zoom), sage border, optional clear button
 * and a `trailing` slot (e.g. the filters button). Pages own all state and behaviour; every other prop
 * (`value`, `onChange`, `onClick`, `onKeyDown`, `autoFocus`, `enterKeyHint`, `id`…) goes to the <input>.
 * Pass `label` for the accessible name, or an `id` with your own <label>.
 * A long placeholder ends in "…" instead of clipping under the trailing buttons; keep it short anyway.
 *
 * @param {{
 *   label?: string,
 *   onClear?: () => void,
 *   trailing?: React.ReactNode,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function SearchField({ label, onClear, trailing, className = '', ...inputProps }) {
  const showClear = Boolean(onClear && inputProps.value);
  const endSlots = (showClear ? 1 : 0) + (trailing ? 1 : 0);

  return (
    <div className={`relative ${className}`}>
      <Search
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
        className="search-icon"
      />
      <input
        type="search"
        aria-label={label}
        {...inputProps}
        className="search-input" data-end-slots={endSlots}
      />
      {endSlots > 0 && (
        <div className="search-actions">
          {showClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="search-clear"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
          {trailing}
        </div>
      )}
    </div>
  );
}
