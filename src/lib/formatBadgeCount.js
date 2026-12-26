/**
 * Formats notification badge count: null when 0, "9+" when > 9.
 *
 * @param {number|null|undefined} count
 * @returns {string|null}
 */
export function formatBadgeCount(count) {
  const n = Number(count) || 0;
  if (n <= 0) return null;
  if (n > 9) return '9+';
  return String(n);
}

