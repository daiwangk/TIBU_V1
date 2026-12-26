/** An absent scope keeps the contract's 15 km default for a known origin. */
export function distanceScope(scope, origin) {
  if (scope === 'city') return { radiusKm: null };
  if (origin && ['2','5','10'].includes(scope)) return { radiusKm: Number(scope) };
  return {};
}
