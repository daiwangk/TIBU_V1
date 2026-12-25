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
  const blocked = disabled || loading;
  const link = href || to;
  // A disabled link has no destination, even via the browser context menu.
  const Tag = link ? (blocked || href ? 'a' : Link) : 'button';
  const props = !link ? { type: 'button', ...rest, disabled: blocked }
    : blocked ? { ...rest, role: 'link', 'aria-disabled': true, tabIndex: -1, onClick: undefined }
      : href ? { ...rest, href } : { ...rest, to };

  return (
    <Tag aria-busy={loading || undefined} data-tone={variant} data-size={size}
      className={`ui-action ${className}`} {...props}>
      {loading && <Spinner size={16} className="text-current" />}
      {children}
    </Tag>
  );
}
