import '../../styles/buyer.css';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Button from '../../components/ui/Button.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import useRouteTitle from '../../layouts/useRouteTitle.js';
import { useAccountDeletionAvailability, useDeleteAccount } from '../../queries/accountDeletion.js';

const fieldClass = 'min-h-11 w-full rounded-btn border border-border bg-surface px-3 text-ink control-focus';

export default function AccountSettingsPage() {
  useRouteTitle('Account settings');
  const available = useAccountDeletionAvailability();
  const deleteAccount = useDeleteAccount();
  const navigate = useNavigate();
  const pending = useRef(false);
  const [showWarning, setShowWarning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (pending.current || confirmation !== 'DELETE') return;
    const form = event.currentTarget;
    const password = new FormData(form).get('password');
    if (!password) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const reload = await deleteAccount({ password, confirmation });
      if (reload) {
        window.location.replace('/');
        return;
      }
      toast.success('Your Tibu account was deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      form.reset();
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div data-buyer="account" className="min-h-svh bg-bg pb-12">
      <PageHeader title="Account settings" fallbackTo="/profile" />
      <main className="mx-auto w-full max-w-xl px-screen pt-4">
        {available.isPending && (
          <div aria-busy="true" aria-label="Loading account settings">
            <Skeleton variant="text" lines={2} />
          </div>
        )}
        {available.isError && <ErrorState message="We couldn't load account settings." onRetry={available.refetch} />}
        {available.data === false && <p className="text-body">Account deletion is currently unavailable.</p>}
        {available.data && !showWarning && (
          <section className="space-y-3 rounded-card border border-border bg-surface p-4">
            <h2 className="font-heading text-lg font-bold text-ink">Delete account</h2>
            <p className="text-sm text-body">Permanently remove your account and account data.</p>
            <Button variant="secondary" onClick={() => setShowWarning(true)}>Delete account</Button>
          </section>
        )}
        {available.data && showWarning && (
          <section className="space-y-4 rounded-card border border-border bg-surface p-4">
            <h2 className="font-heading text-lg font-bold text-ink">Permanently delete your account?</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm text-body">
              <li>Your login, profile, profile images, saved items, recent views, connection history and notification data will be deleted.</li>
              <li>If you own a business, its listings and media will be removed from Tibu.</li>
              <li>Complaint records may be kept without your details.</li>
              <li>Reviews and conversation history are retained with deleted accounts labelled “Deleted user”. Existing participants can still read the messages you sent.</li>
            </ul>
            <form onSubmit={submit} className="space-y-3" aria-busy={busy}>
              <label className="block space-y-1 text-sm font-semibold text-ink">
                <span>Current password</span>
                <input name="password" type="password" autoComplete="current-password" className={fieldClass}
                  maxLength={1024} required disabled={busy} />
              </label>
              <label className="block space-y-1 text-sm font-semibold text-ink">
                <span>Type DELETE to confirm</span>
                <input name="confirmation" value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off" autoCapitalize="off" spellCheck={false} className={fieldClass}
                  maxLength={6} required disabled={busy} />
              </label>
              {error && <p role="alert" className="text-sm text-error">{error}</p>}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" disabled={busy} onClick={() => {
                  setConfirmation('');
                  setError('');
                  setShowWarning(false);
                }}>Cancel</Button>
                <Button type="submit" variant="danger" loading={busy} disabled={confirmation !== 'DELETE'}>
                  {error ? 'Retry account deletion' : 'Permanently delete account'}
                </Button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
