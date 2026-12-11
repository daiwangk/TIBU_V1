export function createOriginCheck(
  exactOrigin: string | undefined,
  originPattern: string | undefined,
) {
  const pattern = originPattern ? new RegExp('^(?:' + originPattern + ')$') : undefined;
  return (origin: string | null) => origin === null
    || origin === exactOrigin
    || (pattern?.test(origin) ?? false);
}
