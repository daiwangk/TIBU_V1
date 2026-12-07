import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { loadAccountDeletionService } from '../services/index.js';
import { qk } from './keys.js';

export function useDiscoveryUpdates() {
  const client = useQueryClient();
  useEffect(() => {
    let unsubscribe;
    let disposed = false;
    let connected = false;
    const prefixes = new Set([
      qk.businesses()[0], qk.products()[0], qk.business()[0], qk.product()[0],
      qk.threads()[0], qk.thread()[0], qk.myThread()[0],
    ]);
    const refresh = () => {
      void client.invalidateQueries({ predicate: (query) => prefixes.has(query.queryKey[0]) });
    };
    const poll = window.setInterval(() => {
      if (!connected && !document.hidden) refresh();
    }, 10_000);
    const resume = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', resume);
    void loadAccountDeletionService().then((service) => {
      if (disposed) return;
      unsubscribe = service.watchDiscoveryRevision(refresh, (subscribed) => {
        connected = subscribed;
        if (subscribed) refresh();
      });
    }).catch(() => { /* The interval covers a failed connection. */ });
    return () => {
      disposed = true;
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', resume);
      unsubscribe?.();
    };
  }, [client]);
}
