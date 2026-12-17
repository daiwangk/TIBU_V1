import { afterEach, describe, expect, it, vi } from 'vitest';

const canonical = 'https://tibu-app.pages.dev';
const apex = 'https://thetibu.in';
const www = 'https://www.thetibu.in';
const productionOrigins = [apex, www, canonical].join(',');
const preview = 'https://pr-104.tibu-app.pages.dev';
const unknown = 'https://example.invalid';
const developmentPattern = String.raw`https://[a-z0-9-]+\.tibu-app\.pages\.dev|http://(?:localhost|127\.0\.0\.1)(?::\d{1,5})?`;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe.each([
  ['submit-complaint', () => import('../submit-complaint/index.ts')],
  ['delete-account', () => import('../delete-account/index.ts')],
] as const)('%s CORS', (_name, loadHandler) => {
  it.each([
    ['production apex origin', apex, productionOrigins, undefined, 204],
    ['production www origin', www, productionOrigins, undefined, 204],
    ['production Pages origin', canonical, productionOrigins, undefined, 204],
    ['production hostname lookalike', apex + '.example.invalid', productionOrigins, undefined, 403],
    ['production non-HTTPS origin', 'http://thetibu.in', productionOrigins, undefined, 403],
    ['a list stays exact-only even if a pattern is configured', preview, productionOrigins, developmentPattern, 403],
    ['a list with a trailing comma fails closed', apex, productionOrigins + ',', undefined, 403],
    ['production preview origin', preview, productionOrigins, undefined, 403],
    ['production unknown origin', unknown, productionOrigins, undefined, 403],
    ['production missing Origin header', undefined, productionOrigins, undefined, 403],
    ['production null origin', 'null', productionOrigins, undefined, 403],
    ['development preview origin', preview, canonical, developmentPattern, 204],
    ['development localhost', 'http://localhost:5173', canonical, developmentPattern, 204],
    ['development lookalike preview', preview + '.example.invalid', canonical, developmentPattern, 403],
    ['missing allowed origin', canonical, undefined, undefined, 403],
    ['empty allowed origin', canonical, '', undefined, 403],
    ['pattern with missing allowed origin', preview, undefined, developmentPattern, 403],
    ['pattern with blank allowed origin', preview, '   ', developmentPattern, 403],
    ['empty Origin header', '', '', undefined, 403],
  ] as const)('%s', async (_scenario, origin, exactOrigin, pattern, status) => {
    const settings: Record<string, string | undefined> = {
      SUPABASE_URL: 'https://backend.example.invalid',
      SUPABASE_SERVICE_ROLE_KEY: 'test-key',
      ACCOUNT_DELETION_ENABLED: 'false',
      CORS_ALLOWED_ORIGIN: exactOrigin,
      CORS_ALLOWED_ORIGIN_PATTERN: pattern,
    };
    let respond: ((request: Request) => Response | Promise<Response>) | undefined;
    vi.stubGlobal('Deno', {
      env: { get: (name: string) => settings[name] },
      serve: (handler: typeof respond) => { respond = handler; },
    });
    await loadHandler();

    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const methods = status === 403 ? ['OPTIONS', 'POST'] : ['OPTIONS'];
    for (const method of methods) {
      const result = await respond!(new Request('https://backend.example.invalid', {
        method,
        headers: origin === undefined ? {} : { Origin: origin },
      }));
      expect(result.status).toBe(status);
      expect(result.headers.get('Access-Control-Allow-Origin')).toBe(status === 204 ? origin : null);
    }
    expect(network).not.toHaveBeenCalled();
  });

  it.runIf(_name === 'submit-complaint')('rejects an invalid complaint at the exact origin without an upstream call', async () => {
    let respond: ((request: Request) => Response | Promise<Response>) | undefined;
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    vi.stubGlobal('Deno', {
      env: { get: (name: string) => name === 'CORS_ALLOWED_ORIGIN' ? canonical : 'fixture' },
      serve: (handler: typeof respond) => { respond = handler; },
    });
    await loadHandler();
    const result = await respond!(new Request('https://backend.example.invalid', {
      method: 'POST',
      headers: { Origin: canonical, 'Content-Type': 'application/json' },
      body: '{',
    }));
    expect(result.status).toBe(400);
    expect(await result.json()).toEqual({ code: 'invalid_complaint' });
    expect(network).not.toHaveBeenCalled();
  });
});
