import { getSupabase } from './client.js';
import { mapSupabaseError } from './errors.js';

/**
 * Unread in-app notifications plus unread enquiry messages (both roles).
 *
 * @returns {Promise<{ notifications: number, enquiries: number }>}
 */
export async function getUnreadCounts() {
  const { data, error } = await getSupabase().rpc('unread_counts');
  if (error) throw mapSupabaseError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    notifications: Number(row?.notifications ?? 0),
    enquiries: Number(row?.enquiries ?? 0),
  };
}
