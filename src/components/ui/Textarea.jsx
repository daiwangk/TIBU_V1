import '../../styles/fields.css';
/**
 * Labelled textarea.
 *
 * @param {{
 *   id: string,
 *   label?: string,
 *   hint?: string,
 *   error?: string,
 *   rows?: number,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function Textarea({ id, label, hint, error, rows = 4, className = '', ...rest }) {
  return (
    <div className={`ui-field-group ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className="ui-field resize-y"
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        aria-invalid={!!error}
        {...rest}
      />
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
