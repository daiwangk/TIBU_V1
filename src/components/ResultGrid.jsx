import { useRef } from 'react';

/** Swipe left on a saved listing. Keep the heart as the single accessible action. */
export default function ResultGrid({ children, className }) {
  const start = useRef(null);
  function begin(event) {
    const point = event.touches[0];
    start.current = event.touches.length === 1 && !event.target.closest('button') &&
      point.clientX < window.innerWidth - 24
      ? { x: point.clientX, y: point.clientY, card: event.target.closest('article') } : null;
  }
  function finish(event) {
    const origin = start.current;
    start.current = null;
    if (!origin?.card || event.touches.length) return;
    const point = event.changedTouches[0];
    if (origin.x - point.clientX < 72 || Math.abs(origin.y - point.clientY) > 24) return;
    origin.card.querySelector('.save-button[aria-pressed="true"]')?.click();
  }
  return (
    <div className={className} onTouchStart={begin} onTouchEnd={finish} onTouchCancel={() => { start.current = null; }}>
      {children}
    </div>
  );
}
