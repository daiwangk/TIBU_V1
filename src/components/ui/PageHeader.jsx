import { ChevronLeft } from 'lucide-react';
import useAppBack from '../../lib/useAppBack.js';
import IconButton from './IconButton';

/**
 * Page header with back navigation, title, and optional right-side actions.
 *
 * Back button behaviour:
 *   - An earlier in-app history entry exists → navigate(-1)
 *   - Otherwise → navigate to `fallbackTo` with `{ replace: true }`
 *
 * @param {{
 *   title: string,
 *   titleAs?: 'h1' | 'p',   // use 'p' when the page body has its own h1
 *   fallbackTo?: string,
 *   actions?: React.ReactNode,
 *   className?: string,
 * }} props
 */
export default function PageHeader({ title, titleAs: TitleTag = 'h1', fallbackTo = '/', actions, className = '' }) {
  const handleBack = useAppBack(fallbackTo);

  return (
    <header data-sticky-header
      className={`route-sticky page-header ${className}`}
    >
      <IconButton label="Go back" onClick={handleBack} className="-ml-2">
        <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>

      <TitleTag className="page-heading">
        {title}
      </TitleTag>

      {actions && (
        <div className="page-header-actions">{actions}</div>
      )}
    </header>
  );
}
