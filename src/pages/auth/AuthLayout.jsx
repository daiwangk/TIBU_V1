import './auth-polish.css';
import '../../styles/buyer.css';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../../components/brand/Logo';

/**
 * Shared frame for the auth screens: logo, then a pastel-topped card with an icon, title and text.
 * Plain document flow (no fixed footer) so the phone keyboard scrolls the submit button into view.
 *
 * @param {{
 *   icon: React.ReactNode,
 *   title: string,
 *   text?: React.ReactNode,
 *   children: React.ReactNode,
 *   footer?: React.ReactNode,
 *   focusTitle?: boolean,
 *   className?: string,
 * }} props
 */
export default function AuthLayout({ icon, title, text, children, footer, focusTitle = false, className = '' }) {
  const titleRef = useRef(null);

  useEffect(() => {
    if (focusTitle) titleRef.current?.focus();
  }, [focusTitle, title]);

  return (
    <div data-buyer="credentials" className={`auth-polish mx-auto flex min-h-[calc(100svh-var(--shell-top,0px))] w-full max-w-md flex-col bg-bg px-screen pt-4 pb-10 lg:pt-12 ${className}`}>
      <Link
        to="/"
        aria-label="Tibu home"
        className="inline-flex min-h-11 min-w-11 items-center self-center rounded-btn control-focus lg:hidden"
      >
        <Logo />
      </Link>

      <main className="mt-4 overflow-hidden rounded-card-lg border border-border bg-surface">
        <div className="auth-card-heading flex flex-col items-center gap-2 border-b border-border px-5 pt-6 pb-5 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-lavender text-primary" aria-hidden="true">
            {icon}
          </span>
          <h1 ref={titleRef} tabIndex={focusTitle ? -1 : undefined} className="font-heading text-2xl font-bold leading-tight text-ink">{title}</h1>
          {text && <p className="font-body text-sm text-body">{text}</p>}
        </div>
        <div className="px-5 pt-5 pb-6">{children}</div>
      </main>

      {footer && <div className="auth-card-footer mt-5 flex flex-col items-center gap-1 text-center font-body text-sm text-body">{footer}</div>}
    </div>
  );
}
