import { lazy } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { loginRedirectPath } from '../lib/authGuard';
import { useAuthStore } from '../stores/auth';

const RoleCheck = lazy(() => import('./RoleCheck'));

const SessionWait = lazy(() => import('./RoleCheck').then(({ SessionWait }) => ({ default: SessionWait })));

/**
 * Signed-in users only. While the session is being restored it shows a spinner (never a redirect);
 * a guest is sent to /login?next=<where they were going>.
 *
 * @param {{ children?: React.ReactNode }} props renders `children`, or the nested route via <Outlet />
 */
export function RequireAuth({ children }) {
  const status = useAuthStore((s) => s.status);
  const { pathname, search } = useLocation();

  if (status === 'loading') return <SessionWait />;
  if (status === 'guest') return <Navigate to={loginRedirectPath(pathname, search)} replace />;
  return children ?? <Outlet />;
}

/**
 * Signed-in users with one of `roles` ('admin' passes any check). The role comes from the profile, so
 * access stays closed until the profile resolves.
 *
 * @param {{ roles: Array<'customer'|'seller'|'admin'>, children?: React.ReactNode }} props
 */
export function RequireRole({ roles, children }) {
  return (
    <RequireAuth>
      <RoleCheck roles={roles}>{children}</RoleCheck>
    </RequireAuth>
  );
}
