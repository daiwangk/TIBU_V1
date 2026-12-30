/**
 * Notifications adapter — CONTRACT §6–§7.
 * List/update own rows under RLS. The only writable column is `read_at`.
 */

import { getSupabase } from './client.js';
import { mapSupabaseError } from './errors.js';
import { mapNotification } from './mappers.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/**
 * Newest-first inbox for the signed-in user.
 *
 * @param {{ limit?: number, offset?: number, before?: {createdAt: string, id: string} }} [params]
 * @returns {Promise<import('../contract.js').Notification[]>}
 */
export async function listNotifications({ limit, offset, before } = {}) {
  const take = Math.min(limit ?? DEFAULT_LIMIT, MAX_LIMIT);
  const skip = offset ?? 0;
  let query = getSupabase()
    .from('notifications')
    .select('id,type,title,body,link,created_at,read_at,payload')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
  if (before) {
    const { createdAt, id } = before;
    // Keep the original Postgres timestamp precision across page boundaries.
    if (!/^\d+$/.test(id) || !/^[\dT:.+Z-]+$/.test(createdAt) || !Number.isFinite(Date.parse(createdAt))) {
      throw new TypeError('Invalid notification cursor');
    }
    query = query.or(`created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`);
  }
  const { data, error } = await query.range(skip, skip + take - 1);
  if (error) throw mapSupabaseError(error);
  return (data ?? []).map(mapNotification);
}

/**
 * Mark notifications read. `'all'` = unread rows only. Only `read_at` is written.
 *
 * @param {string[]|'all'} ids
 * @returns {Promise<void>}
 */
export async function markNotificationsRead(ids) {
  if (ids !== 'all' && (!Array.isArray(ids) || ids.length === 0)) return;

  const client = getSupabase();
  let lastExistingId;
  if (ids === 'all') {
    // Identity IDs increase: bound this action before the write so later arrivals stay unread.
    const { data, error } = await client.from('notifications')
      .select('id').order('id', { ascending: false }).limit(1).maybeSingle();
    if (error) throw mapSupabaseError(error);
    if (!data) return;
    lastExistingId = data.id;
  }

  let query = client
    .from('notifications')
    .update({ read_at: new Date().toISOString() });

  query = ids === 'all'
    ? query.is('read_at', null).lte('id', lastExistingId)
    : query.in('id', ids);

  const { error } = await query;
  if (error) throw mapSupabaseError(error);
}

/** Authenticated recipient only. The RPC rechecks visibility at navigation time. */
export async function listDigestShops(token) {
  const { data, error } = await getSupabase().rpc('nearby_digest_shops', { p_token: token });
  if (error) throw mapSupabaseError(error);
  return (data ?? []).map(({ slug, name, locality }) => ({ slug, name, locality }));
}
