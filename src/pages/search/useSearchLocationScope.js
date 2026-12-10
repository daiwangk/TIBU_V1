import { useEffect, useRef } from 'react';

export default function useSearchLocationScope(origin, cityWide, setSearchParams) {
  const area = origin ? `${origin.lat},${origin.lng}` : null;
  const lastArea = useRef(area);

  useEffect(() => {
    if (lastArea.current === area) return;
    lastArea.current = area;
    if (!cityWide) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('scope');
      return next;
    }, { replace: true });
  }, [area, cityWide, setSearchParams]);
}
