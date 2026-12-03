import { useEffect, useState } from 'react';

// A stale request should offer recovery while it is still waiting for the network.
export function useSlowRequest(pending) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), 4000);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  return pending && slow;
}
