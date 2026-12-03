/**
 * Placeholder text wordmark: "TIBU" in Nunito 900 plum.
 * Render it through `Logo.jsx` (design-system rule), not directly.
 * TODO(logo): replace with the client's final logo when it arrives; only this file changes.
 *
 * @param {{ size?: 'sm' | 'md' | 'lg', className?: string }} props
 */
export default function Wordmark({ size = 'md' }) {
  return (
    <span className="wordmark">
      <span className="wordmark-name" data-size={size}>
        TIBU
      </span>
    </span>
  );
}
