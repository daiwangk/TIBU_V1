import { Check } from 'lucide-react';
import '../../styles/buyer.css';
import { useMe, useUpdateMe } from '../../queries/me';
import PageHeader from '../../components/ui/PageHeader';
import Switch from '../../components/ui/Switch';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';

/**
 * Notification settings screen: toggle digest notifications without browser push permissions.
 */
export default function NotificationSettingsPage() {
  const { data: profile, isPending, isError, refetch } = useMe();
  const updateMeMutation = useUpdateMe();

  return (
    <div data-buyer="preferences" className="min-h-screen bg-bg pb-12">
      <PageHeader title="Notification settings" fallbackTo="/notifications" />

      <main className="mx-auto w-full max-w-xl px-screen pt-4">
        {isPending && (
          <div className="rounded-card border border-border bg-surface p-4" aria-busy="true">
            <Skeleton variant="text" lines={2} />
          </div>
        )}

        {isError && (
          <ErrorState
            message="We couldn't load your notification settings. Please try again."
            onRetry={() => refetch()}
          />
        )}

        {!isPending && !isError && !profile && (
          <EmptyState
            title="Notification settings unavailable"
            text="We couldn’t find your profile."
            action={{ label: 'Try again', onClick: () => refetch() }}
          />
        )}

        {!isPending && !isError && profile && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center rounded-card border border-border bg-surface px-4 py-3">
              <Switch
                id="digest-notifications-switch"
                label="Grouped updates about new businesses near me"
                checked={updateMeMutation.isPending ? updateMeMutation.variables.notifyDigest : profile.notifyDigest !== false}
                disabled={updateMeMutation.isPending}
                onChange={(checked) => updateMeMutation.mutate({ notifyDigest: checked })}
                className="flex-1"
              />
            </div>
            <div role="status" className="flex min-h-11 items-center gap-2 px-2 text-sm text-body">
              {updateMeMutation.isPending && 'Saving…'}
              {updateMeMutation.isSuccess && <><Check size={18} aria-hidden="true" /> Preferences saved</>}
              {updateMeMutation.isError && (
                <button type="button" className="control-focus min-h-11 text-primary underline"
                  onClick={() => updateMeMutation.mutate(updateMeMutation.variables)}>
                  Couldn&apos;t save. Try again
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

