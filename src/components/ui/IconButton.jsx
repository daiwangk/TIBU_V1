/**
 * Icon-only button with required accessible label.
 * Always renders a `<button>` — 44×44 minimum touch target.
 *
 * @param {{
 *   label: string,
 *   children: React.ReactNode,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function IconButton({ label, children, className = '', ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`icon-button ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
