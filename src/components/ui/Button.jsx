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
  const isDisabled = disabled || loading;
  const Tag = href ? 'a' : to ? Link : 'button';
  const elementProps = href ? { href } : to ? { to } : { type: 'button', disabled: isDisabled };

  return (
    <Tag {...elementProps} aria-disabled={Tag === 'button' ? undefined : isDisabled} data-variant={variant} data-size={size} className={`ui-button ${className}`} {...rest}>
      {loading && <Spinner size={16} className="text-current" />}
      {children}
    </Tag>
  );
}
