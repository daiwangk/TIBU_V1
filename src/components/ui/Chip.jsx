/**
 * Toggleable chip — for filter or selection UIs. Inactive: soft sage with ink text; active: plum.
 *
 * @param {{
 *   active?: boolean,
 *   onToggle?: () => void,
 *   children: React.ReactNode,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function Chip({ active = false, onToggle, children, className = '', ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={rest.role === 'tab' ? undefined : active}
      onClick={onToggle}
      className={`ui-chip ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
