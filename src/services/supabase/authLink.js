// Only this page load's implicit callback can authorize a link flow. Keep
// credentials inside the adapter, never in the public session or browser storage.
export function createAuthLink() {
  let token;
  let expected;
  let proof;
  let path;

  function clear() {
    token = expected = proof = undefined;
  }

  return {
    capture(url) {
      clear();
      const fragment = new URLSearchParams(url.hash.slice(1));
      const type = fragment.get('type');
      const route = url.pathname;
      if (route !== '/reset-password' && route !== '/auth/callback') return true;
      if ([fragment, url.searchParams].some(params => params.has('error') || params.has('error_code'))) return false;
      if (fragment.getAll('type').length !== 1 || !fragment.get('refresh_token')) return false;
      if (route === '/reset-password' ? type !== 'recovery' : type !== 'signup') return false;
      path = route;
      token = fragment.get('access_token');
      expected = type === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN';
      return Boolean(token);
    },
    observe(session, event) {
      if (!token) return null;
      if ((globalThis.location?.pathname && location.pathname !== path) || !session?.user?.id || session.access_token !== token || !(session.expires_at * 1000 > Date.now())) {
        clear();
      } else if (event === expected && !proof) {
        proof = { kind: expected, userId: session.user.id, until: session.expires_at * 1000 };
        expected = undefined;
      } else if (event === 'SIGNED_OUT') clear();
      return proof ?? (token && event === 'INITIAL_SESSION' ? { kind: 'pending' } : null);
    },
    permits(session) {
      return proof?.kind === 'PASSWORD_RECOVERY' && proof.until > Date.now()
        && session?.user?.id === proof.userId && session.access_token === token;
    },
    clear,
  };
}

export const authLink = createAuthLink();
