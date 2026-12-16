import { fallbackShell, siteOrigin, withOgTags, type OgContext } from './_lib/og';

export const onRequest = async ({ env, request }: OgContext): Promise<Response> => {
  const shell = await fallbackShell(env, request);
  try {
    return withOgTags(shell, {
      type: 'website',
      title: 'tibu — local homegrown businesses',
      description: 'Discover homegrown local businesses near you on Tibu.',
      image: null,
      url: `${siteOrigin(env, request)}/`,
    });
  } catch {
    return shell;
  }
};
