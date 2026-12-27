import './seller.css';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { RequireRole } from '../../app/guards';
import ErrorState from '../../components/ui/ErrorState';
import AccountRecovery from '../../app/AccountRecovery';
import { useSlowRequest } from '../../app/useSlowRequest';
import { qk } from '../../queries/keys';
import { sellerGateRedirect } from '../../lib/sellerGate';
import { useMyBusiness } from '../../queries/seller';

function BusinessCheck() {
  const { pathname } = useLocation();
  const { data: business, isLoading, isError, error, refetch } = useMyBusiness();
  const queryClient = useQueryClient();
  const slow = useSlowRequest(isLoading);
  // A failed background refetch keeps the data, so it must not unmount the page a seller is working on.
  const showError = isError && business === undefined;

  if (isLoading) {
    return (
      <AccountRecovery
        message={slow ? 'Your shop is taking longer than expected to load.' : undefined}
        onRetry={() => void queryClient.resetQueries({ queryKey: qk.myBusiness, exact: true })}
      />
    );
  }
  if (showError) {
    return (
      <main>
        <h1 className="sr-only">Your shop</h1>
        <ErrorState error={error} onRetry={() => refetch()} />
      </main>
    );
  }

  const redirectTo = sellerGateRedirect(business, pathname);
  if (redirectTo) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}

/**
 * Layout route for everything under /seller: signed-in sellers only, and a seller who has not yet
 * submitted a shop (no business, or a draft) is sent to /seller/onboarding.
 */
export default function SellerGate() {
  return (
    <RequireRole roles={['seller']}>
      <BusinessCheck />
    </RequireRole>
  );
}
