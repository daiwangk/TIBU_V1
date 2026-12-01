/**
 * Brand tagline in the script font (Caveat 600). Sage-strong text: 4.9:1 on `bg` (D40).
 *
 * @param {{ className?: string }} props
 */
export default function Tagline({ className = '' }) {
  return (
    <span className={`tagline ${className}`}>
      Discover Homegrown Businesses around you.
    </span>
  );
}
