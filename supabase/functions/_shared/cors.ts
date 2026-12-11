export function createOriginCheck(
  exactOrigin: string | undefined,
  originPattern: string | undefined,
) {
  const canonicalOrigin = exactOrigin?.trim();
  const pattern = canonicalOrigin && originPattern
    ? new RegExp('^(?:' + originPattern + ')$')
    : undefined;
  return (origin: string | null) => origin === null || Boolean(
    canonicalOrigin && origin && (origin === canonicalOrigin || pattern?.test(origin)),
  );
}
