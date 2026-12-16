export function createOriginCheck(
  configuredOrigins: string | undefined,
  originPattern: string | undefined,
) {
  const origins = (configuredOrigins ?? '').split(',').map((origin) => origin.trim());
  const valid = origins.every((origin) => {
    try {
      const url = new URL(origin);
      return (url.protocol === 'https:' || url.protocol === 'http:') && url.origin === origin;
    } catch {
      return false;
    }
  });
  if (!valid) return () => false;

  // A list is exact-only. A single configured origin preserves the dev preview pattern.
  const pattern = origins.length === 1 && originPattern
    ? new RegExp('^(?:' + originPattern + ')$')
    : undefined;
  return (origin: string | null) => Boolean(
    origin && origin !== 'null' && (origins.includes(origin) || pattern?.test(origin)),
  );
}
