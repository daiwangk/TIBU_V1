import { useEffect } from 'react';

// A business page can have several dirty forms. Prompt once per navigation.
const active = new Set();

function beforeUnload(event) {
  event.preventDefault();
  event.returnValue = true;
}

function onLeave(event) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = event.target.closest('a[href], [data-step-back], .page-header button[aria-label="Go back"]');
  if (!destination || destination.target === '_blank' || destination.getAttribute('href')?.startsWith('#')) return;
  if (!window.confirm('Leave this page? Unsaved changes or pending uploads may be lost.')) {
    event.preventDefault();
    event.stopPropagation();
  }
}

/** Guard document exits and in-app links without persisting private fields to web storage. */
export default function useSellerGuard(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const key = Symbol();
    active.add(key);
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', onLeave, true);
    return () => {
      active.delete(key);
      if (active.size) return;
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', onLeave, true);
    };
  }, [dirty]);
}
