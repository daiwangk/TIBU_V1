import { lazy, Suspense, useEffect, useState } from 'react';
import { handlePendingStorageEvent, useLoginGateStore } from '../stores/loginGate';
import { useAuthStore } from '../stores/auth';
import Sheet from './ui/Sheet';

const LoginSheetBody = lazy(() => import('./LoginSheetBody'));

export default function LoginSheet() {
  const { open, cancel } = useLoginGateStore();
  const authenticated = useAuthStore(s => s.status === 'authenticated');
  const visible = open && !authenticated;
  const [requested, setRequested] = useState(visible);
  if (visible && !requested) setRequested(true);

  // Keep tab synchronisation active even before the first gated action.
  useEffect(() => {
    window.addEventListener('storage', handlePendingStorageEvent);
    return () => window.removeEventListener('storage', handlePendingStorageEvent);
  }, []);

  // Keep the loaded sheet mounted for its normal close and focus restoration.
  if (!requested) return null;
  return (
    <Suspense fallback={<Sheet open={visible} onClose={cancel} title="Loading sign-in…" />}>
      <LoginSheetBody visible={visible} />
    </Suspense>
  );
}
