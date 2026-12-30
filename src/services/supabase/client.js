import { authLink } from './authLink.js';
import { createClient } from '@supabase/supabase-js';
import { AppError } from '../errors.js';

/** @type {import('@supabase/supabase-js').SupabaseClient|null} */
let client = null;

/**
 * True when a value looks like a privileged Supabase key (new-style secret key, or a JWT whose role
 * is the privileged one). Such a key in a VITE_* variable would ship to every browser and bypass RLS.
 * @param {unknown} value
 * @returns {boolean}
 */
export function looksLikeSecretKey(value) {
  const key = String(value ?? '').trim();
  if (/^sb_secre[t]_/.test(key)) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    const role = json?.role;
    return typeof role === 'string' && /^service_rol[e]$/.test(role);
  } catch {
    return false;
  }
}

/**
 * Lazily create one browser Supabase client from public Vite env vars.
 * Throws `AppError('config')` when URL/anon key are missing so mock builds work without them.
 *
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
export function getSupabase() {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new AppError(
      'config',
      'Missing the Supabase URL or public key.',
    );
  }

  if (looksLikeSecretKey(anonKey)) {
    throw new AppError(
      'config',
      'Use a public Supabase key. Remove and rotate the privileged key.',
    );
  }

  client = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: (url, params) => Boolean(params.access_token || params.error || params.error_code || params.error_description)
        && authLink.capture(url),
    },
  });
  return client;
}
