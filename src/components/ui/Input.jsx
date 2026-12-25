import '../../styles/fields.css';
/**
 * Labelled text input. 16px text so iOS Safari doesn't zoom on focus; sage border (3.5:1), error border/text.
 *
 * @param {{
 *   id: string,
 *   label?: string,
 *   hint?: string,
 *   error?: string,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function Input({ id, label, hint, error, className = '', ...rest }) {
  return (
    <div className={`ui-field-group ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className="ui-field"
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
