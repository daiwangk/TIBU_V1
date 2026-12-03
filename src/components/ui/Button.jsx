import { Link } from 'react-router-dom';
import Spinner from './Spinner';

/**
 * Primary action button.
 *
 * Renders as:
 *   - `<a>` when `href` is given (external links)
 *   - `<Link>` when `to` is given (internal navigation)
 *   - `<button>` otherwise
 *
 * @param {{
 *   variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger',
 *   size?: 'sm' | 'md' | 'lg',
 *   loading?: boolean,
 *   disabled?: boolean,
 *   href?: string,
 *   to?: string,
 *   children: React.ReactNode,
 *   className?: string,
 *   [key: string]: any,
 * }} props
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  href,
  to,
  children,
  className = '',
  ...rest
}) {
  // accent: white on sage-strong 5.5:1 (never white on plain `sage`, D40). danger: outlined, error on surface 6.4:1.
  const variantClasses = {
    primary:
      'bg-primary text-primary-fg hover:opacity-90 active:opacity-80',
    secondary:
      'bg-surface text-primary border border-primary hover:bg-lavender active:bg-lavender',
    accent:
      'bg-sage-strong text-primary-fg hover:bg-sage-strong/95 active:bg-sage-strong/90',
    ghost:
      'bg-transparent text-body hover:bg-lavender active:bg-lavender',
    danger:
      'bg-surface text-error border border-error hover:bg-blush active:bg-blush',
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm min-h-11',
    md: 'px-4 py-2.5 text-sm min-h-11',
    lg: 'px-6 py-3 text-base min-h-13',
  };

  const base = `
    inline-flex items-center justify-center gap-2
    rounded-full font-body font-semibold
    press-feedback control-focus
    ${variantClasses[variant] ?? variantClasses.primary}
    ${sizeClasses[size] ?? sizeClasses.md}
    ${className}
  `;

  const isDisabled = disabled || loading;
  const Tag = href ? 'a' : to ? Link : 'button';
  const elementProps = href ? { href } : to ? { to } : { type: 'button', disabled: isDisabled };

  return (
    <Tag {...elementProps} aria-disabled={Tag === 'button' ? undefined : isDisabled} className={base} {...rest}>
      {loading && <Spinner size={16} className="text-current" />}
      {children}
    </Tag>
  );
}
