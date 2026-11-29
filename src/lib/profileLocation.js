/**
 * Resolve the signed-in account's search default. A loaded profile with no valid home area
 * clears an existing profile default. Explicit browser choices always take precedence.
 *
 * @param {{ source: string|null }|null|undefined} location
 * @param {{ homeLat?: number|null, homeLng?: number|null, homeLocality?: string|null }|null|undefined} profile
 * @returns {{ lat: number, lng: number, label: string }|'clear'|null}
 */
export function resolveProfileLocationDefault(location, profile) {
  if (!profile || !location || (location.source !== null && location.source !== 'profile')) return null;

  const { homeLat, homeLng, homeLocality } = profile;
  if (typeof homeLat !== 'number' || !Number.isFinite(homeLat) || Math.abs(homeLat) > 90
    || typeof homeLng !== 'number' || !Number.isFinite(homeLng) || Math.abs(homeLng) > 180) {
    return location.source === 'profile' ? 'clear' : null;
  }

  return {
    lat: homeLat,
    lng: homeLng,
    label: homeLocality ?? 'Home area',
  };
}
