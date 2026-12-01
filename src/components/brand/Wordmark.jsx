import Tagline from './Tagline';

/**
 * Placeholder text wordmark: "TIBU" in Nunito 900 plum and an optional tagline below.
 * Render it through `Logo.jsx` (design-system rule), not directly.
 * TODO(logo): replace with the client's final logo when it arrives; only this file changes.
 *
 * @param {{ size?: 'sm' | 'md' | 'lg', tagline?: boolean, className?: string }} props
 */
export default function Wordmark({ size = 'md', tagline = false, className = '' }) {
  return (
    <span className={`wordmark ${className}`}>
      <span className="wordmark-name" data-size={size}>
        TIBU
      </span>
      {tagline && <Tagline className="mt-1" />}
    </span>
  );
}
