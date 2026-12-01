/**
 * Toggle switch. role="switch" with aria-checked.
 *
 * @param {{
 *   id: string,
 *   checked: boolean,
 *   onChange: (checked: boolean) => void,
 *   label?: string,
 *   disabled?: boolean,
 *   className?: string,
 * }} props
 */
export default function Switch({ id, checked, onChange, label, disabled = false, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-body text-ink flex-1 cursor-pointer">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`
          relative inline-flex items-center
          size-11 rounded-full shrink-0
          control-focus
        `}
      >
        <span
          aria-hidden="true"
          className={`
            flex h-6 w-full items-center rounded-full px-0.5
            ${checked ? 'bg-primary' : 'bg-border'}
          `}
        >
          <span
            className={`size-5 rounded-full bg-surface shadow-sm motion-safe:transition-transform duration-(--motion-standard) ease-ui ${checked ? 'translate-x-5' : ''}`}
          />
        </span>
      </button>
    </div>
  );
}
