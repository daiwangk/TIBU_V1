import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollByEntry = new Map();
const MAX_ENTRIES = 20;

/** Remember the results position when opening a listing from this history entry. */
export default function useSearchReturn(resultsReady) {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const returning = navigation === 'POP' && scrollByEntry.has(key);

  useLayoutEffect(() => {
    if (!resultsReady || !returning) return;
    const offset = scrollByEntry.get(key);
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: offset, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, resultsReady, returning]);

  function remember() {
    if (!scrollByEntry.has(key) && scrollByEntry.size >= MAX_ENTRIES) {
      scrollByEntry.delete(scrollByEntry.keys().next().value);
    }
    scrollByEntry.set(key, window.scrollY);
  }

  return { remember, returning };
}
