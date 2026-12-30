import { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/auth';

// Supabase dispatches the link event after INITIAL_SESSION. A restored
// session alone is never confirmation, even if a user is already signed in.
export default function useEmailLink(kind) {
  const status = useAuthStore(s => s.status);
  const userId = useAuthStore(s => s.session?.userId);
  const link = useAuthStore(s => s.link);
  const [expired, setExpired] = useState(null);

  useEffect(() => {
    if (!link) return;
    const timer = setTimeout(() => setExpired(link),
      link.kind === 'pending' ? 5000 : Math.max(0, link.until - Date.now()));
    return () => {
      clearTimeout(timer);
      queueMicrotask(() => {
        if (useAuthStore.getState().link === link && location.pathname !==
          (kind === 'PASSWORD_RECOVERY' ? '/reset-password' : '/auth/callback')) {
          useAuthStore.setState({ link: null });
        }
      });
    };
  }, [link, kind]);

  if (status === 'loading' || (link?.kind === 'pending' && expired !== link)) return 'loading';
  return status === 'authenticated' && link?.kind === kind && link.userId === userId && expired !== link
    ? 'valid' : 'invalid';
}
