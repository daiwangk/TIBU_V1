import '../../styles/fields.css';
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
        <label htmlFor={id} className="text-sm font-body text-ink min-w-0 flex-1 cursor-pointer">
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
        className="relative ui-switch control-focus"
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}
