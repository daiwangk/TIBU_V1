import { useLayoutEffect, useRef } from 'react';

// Animate only the changed selection, once the URL-backed results have committed.
export default function useFilterArrival(searchParams) {
  const filterOrigin = useRef(null);
  useLayoutEffect(() => {
    const from = filterOrigin.current;
    filterOrigin.current = null;
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const chip = document.querySelector('.search-toolbar [data-filter="' + from.param + '"]');
    if (!chip) return;
    const box = chip.getBoundingClientRect();
    if (box.left < 0 || box.right > innerWidth) return;
    const dx = Math.max(-12, Math.min(12, (from.x - box.left) / 12));
    const dy = Math.sign(from.y - box.top) * 6;
    const style = getComputedStyle(chip);
    const animation = chip.animate?.([
      { transform: `translate(${dx}px,${dy}px) scale(.96)`, opacity: .6 },
      { transform: 'none', opacity: 1 },
    ], { duration: parseFloat(style.getPropertyValue('--motion-standard')) || 200, easing: style.getPropertyValue('--ease-ui').trim() || 'ease-out' });
    return () => animation?.cancel();
  }, [searchParams]);

  return (next, rect) => {
    const param = ['cat', 'today', 'sort', 'price', 'readyBy'].find(k => next.has(k) && next.get(k) !== searchParams.get(k));
    if (rect && param) filterOrigin.current = { param, x: rect.left + rect.width / 2, y: rect.top };
  };
}
