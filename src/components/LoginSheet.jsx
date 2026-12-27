import { lazy, Suspense, useEffect } from 'react';
import { gateTitle } from '../lib/gateTitle';
import { useAuthStore } from '../stores/auth';
import { handlePendingStorageEvent, useLoginGateStore } from '../stores/loginGate';
import Sheet from './ui/Sheet';

// The form (react-hook-form + zod) downloads the first time the sheet opens, not with the app.
const LoginSheetBody = lazy(() => import('./LoginSheetBody'));

/**
 * Bottom sheet for gated actions (D10, D11), driven by `src/stores/loginGate.js`. Mounted once in App.jsx
 * (inside the router). After a successful login it closes and GateResumer replays the pending action.
 */
export default function LoginSheet() {
  const open = useLoginGateStore((s) => s.open);
  const pending = useLoginGateStore((s) => s.pending);
  const cancel = useLoginGateStore((s) => s.cancel);
  const status = useAuthStore((s) => s.status);

  // Another tab took or cancelled the action: close this tab's sheet instead of leaving it stale.
  useEffect(() => {
    window.addEventListener('storage', handlePendingStorageEvent);
    return () => window.removeEventListener('storage', handlePendingStorageEvent);
  }, []);

  // Signed in meanwhile (e.g. in another tab): never show the sheet to a signed-in user.
  const visible = open && status !== 'authenticated';
  const title = gateTitle(pending);

  return (
    <Sheet open={visible} onClose={cancel} title={title}>
      {visible && (
        <Suspense fallback={<p className="p-4 text-center text-body" role="status">Loading sign-in…</p>}>
          <LoginSheetBody />
        </Suspense>
      )}
    </Sheet>
  );
}
