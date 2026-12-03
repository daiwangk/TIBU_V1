import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet } from 'react-router-dom';
import { roleAllowed } from '../lib/authGuard';
import { qk } from '../queries/keys';
import { useMe } from '../queries/me';
import AccountRecovery from './AccountRecovery';
import { useSlowRequest } from './useSlowRequest';

export default function RoleCheck({ roles, children }) {
  const { data: profile, isPending, isError } = useMe();
  const queryClient = useQueryClient();
  const slow = useSlowRequest(isPending);

  if (isPending || isError || !profile) {
    let message;
    if (slow) message = 'Your profile is taking longer than expected to load.';
    else if (isError) message = "We couldn't load your profile.";
    else if (!isPending) message = 'Your account profile is unavailable.';

    return (
      <AccountRecovery
        message={message}
        onRetry={() => void queryClient.resetQueries({ queryKey: qk.me, exact: true })}
      />
    );
  }

  if (!roleAllowed(profile.role, roles)) return <Navigate to="/" replace />;
  return children ?? <Outlet />;
}

export function SessionWait() {
  const slow = useSlowRequest(true);

  return (
    <AccountRecovery
      message={slow ? 'Your session is taking longer than expected to restore.' : undefined}
      onRetry={() => window.location.reload()}
      canSignOut={false}
    />
  );
}
