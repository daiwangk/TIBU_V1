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
      className={`
        inline-flex items-center justify-center
        min-w-11 min-h-11 rounded-btn
        text-body hover:bg-lavender active:bg-lavender
        press-feedback control-focus
        ${className}
      `}
      {...rest}
    >
      {children}
    </button>
  );
}
