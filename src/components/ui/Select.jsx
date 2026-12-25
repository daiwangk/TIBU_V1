import '../../styles/fields.css';
import { ChevronDown } from 'lucide-react';

/**
 * Native select wrapper with label, chevron and error state. 16px text (no iOS zoom), sage border.
 * `compact`: a chip-height pill for filter rows (e.g. Category sort / price).
 *
 * @param {{
 *   id: string,
 *   label?: string,
 *   hint?: string,
 *   error?: string,
 *   compact?: boolean,
 *   children: React.ReactNode,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function Select({ id, label, hint, error, compact = false, children, className = '', ...rest }) {
  return (
    <div className={`ui-field-group ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={`ui-field appearance-none ${compact ? 'ui-compact' : ''}`}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          aria-invalid={!!error}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-body ${compact ? 'right-3' : 'right-3.5'}`}
        />
      </div>
      {hint && !error && (
        <span id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-sm text-error font-semibold">
          {error}
        </span>
      )}
    </div>
  );
}
