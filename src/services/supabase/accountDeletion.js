import { AppError } from '../errors.js';
import { getSupabase } from './client.js';
import { mapSupabaseError } from './errors.js';

export function watchDiscoveryRevision(onChange, onStatus) {
  const client = getSupabase();
  const channel = client.channel('discovery-revision')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'discovery_revision' }, onChange)
    .subscribe((status) => onStatus(status === 'SUBSCRIBED'));
  return () => { void client.removeChannel(channel); };
}

export async function isAccountDeletionAvailable() {
  const { data, error } = await getSupabase().rpc('account_deletion_available');
  if (error?.code === 'PGRST202' || error?.code === '42883') return false;
  if (error) throw mapSupabaseError(error);
  return data === true;
}

const messages = {
  last_admin: 'Assign another admin before deleting this account.',
  incorrect_password: 'That password did not match. Enter your current password and try again.',
  rate_limited: 'Too many password attempts. Wait a few minutes and try again.',
  auth_required: 'Sign in again with this account and reopen Account settings to retry.',
  invalid_confirmation: 'Enter your password and type DELETE to confirm.',
  unavailable: 'Account deletion is temporarily unavailable.',
};

export async function deleteMyAccount({ password, confirmation }) {
  const { data, error } = await getSupabase().functions.invoke('delete-account', {
    body: { password, confirmation },
  });
  if (!error && data?.code === 'deleted') return;
  const response = await error?.context?.json?.().catch(() => null);
  if (response && Object.hasOwn(messages, response.code)) {
    throw new AppError('validation', messages[response.code]);
  }
  throw new AppError('network', 'We could not finish deleting your account. Try again to resume.');
}

export async function clearDeletedAccountSession() {
  const auth = getSupabase().auth;
  try {
    const { error } = await auth.signOut({ scope: 'local' });
    if (!error) return false;
  } catch {
    // The server has already removed the account and its refresh tokens.
  }
  const hostname = new URL(import.meta.env.VITE_SUPABASE_URL).hostname;
  const storageKey = `sb-${hostname.split('.')[0]}-auth-token`;
  try {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(`${storageKey}-code-verifier`);
    localStorage.removeItem(`${storageKey}-user`);
  } catch {
    // Storage is inaccessible. Reload to discard the in-memory client.
  }
  return true;
}
