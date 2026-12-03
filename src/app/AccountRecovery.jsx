import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { useSignOut } from '../queries/auth';

export default function AccountRecovery({ message, onRetry, canSignOut = true }) {
  const signOut = useSignOut();

  if (!message) {
    return (
      <main className="grid min-h-svh place-items-center" aria-busy="true">
        <h1 className="sr-only">Loading your account</h1>
        <span role="status" aria-label="Loading"><Spinner size={32} /></span>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-screen py-8">
      <h1 className="section-heading">Account recovery</h1>
      <p role="status" className="text-muted">{message}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onRetry} disabled={signOut.isPending}>Retry</Button>
        {canSignOut && <Button variant="secondary" loading={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>}
      </div>
    </main>
  );
}
