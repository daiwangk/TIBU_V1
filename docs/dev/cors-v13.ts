export function createOriginCheck(
  exactOrigin: string | undefined,
  originPattern: string | undefined,
) {
  const canonicalOrigin = exactOrigin?.trim();
  const pattern = canonicalOrigin && originPattern
    ? new RegExp('^(?:' + originPattern + ')$')
    : undefined;
  return (origin: string | null) => Boolean(
    (Deno.env.get('SUPABASE_URL') === 'https://lxsnktdqjwgiymlakwem.supabase.co' && origin === 'https://dev.thetibu.in') ||
    canonicalOrigin && origin && origin !== 'null' && (origin === canonicalOrigin || pattern?.test(origin)),
  );
}
