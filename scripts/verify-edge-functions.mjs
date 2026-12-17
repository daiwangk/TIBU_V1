import { pathToFileURL } from 'node:url';

const productionRef = 'srsffetceelvlciscfat';
const developmentRef = 'lxsnktdqjwgiymlakwem';
const liveOrigin = 'https://tibu-app.pages.dev';
const previewPattern = /^https:\/\/[a-z0-9-]+\.tibu-app\.pages\.dev$/;
const defaultPreview = 'https://polish-pre-uat-ux.tibu-app.pages.dev';

export async function verifyEdgeFunctions({
  ref,
  previewOrigin = defaultPreview,
  disabledUserToken,
  domainCutover = false,
}) {
  if (![productionRef, developmentRef].includes(ref)) throw new Error('Unexpected project ref.');
  const production = ref === productionRef;
  if (!previewPattern.test(previewOrigin)) throw new Error('Expected a Tibu Cloudflare preview origin.');
  if (domainCutover && !production) throw new Error('Domain cutover checks require the production project.');
  if (production && !domainCutover && !disabledUserToken) throw new Error('A disposable authenticated session is required for the production disabled check.');
  console.log('Project ref ' + ref);

  const tests = [
    { label: 'Pages', origin: liveOrigin, status: 204 },
    ...(domainCutover ? [
      { label: 'apex', origin: 'https://thetibu.in', status: 204 },
      { label: 'www', origin: 'https://www.thetibu.in', status: 204 },
    ] : []),
    { label: 'preview', origin: previewOrigin, status: production ? 403 : 204 },
    { label: 'unknown', origin: 'https://unknown.example.invalid', status: 403 },
    { label: 'missing', origin: undefined, status: 403 },
    { label: 'null', origin: 'null', status: 403 },
  ];
  const failures = [];

  async function check(fn, label, method, expected, origin, token) {
    const headers = {};
    if (origin !== undefined) headers.Origin = origin;
    if (token) headers.Authorization = 'Bearer ' + token;
    if (method === 'POST') headers['Content-Type'] = 'application/json';
    try {
      console.log(ref);
      const response = await fetch('https://' + ref + '.supabase.co/functions/v1/' + fn, {
        method, headers, body: method === 'POST' ? '{' : undefined,
        redirect: 'error', signal: AbortSignal.timeout(15_000),
      });
      const header = response.headers.get('Access-Control-Allow-Origin');
      const correctOrigin = expected === 403 ? header === null : header === origin;
      const passed = response.status === expected && correctOrigin;
      console.log((passed ? 'PASS ' : 'FAIL ') + fn + ' ' + label + ' ' + method + ' ' + response.status);
      await response.body?.cancel();
      if (!passed) failures.push(label);
    } catch {
      console.log('FAIL ' + fn + ' ' + label + ' ' + method + ' no HTTP response');
      failures.push(label);
    }
  }

  for (const fn of ['submit-complaint', 'delete-account']) {
    for (const { label, origin, status } of tests) {
      await check(fn, label, 'OPTIONS', status, origin);
      if (status === 403) await check(fn, label, 'POST', 403, origin);
    }
    if (domainCutover) continue;
    const postOrigin = production ? liveOrigin : previewOrigin;
    if (fn === 'submit-complaint') {
      await check(fn, 'malformed complaint', 'POST', 400, postOrigin);
    } else {
      await check(fn, 'unauthenticated', 'POST', 401, postOrigin);
      if (disabledUserToken) await check(fn, 'authenticated while disabled', 'POST', 404, postOrigin, disabledUserToken);
    }
  }
  if (failures.length) throw new Error(failures.length + ' Edge Function HTTP checks failed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await verifyEdgeFunctions({
      ref: process.argv[2],
      previewOrigin: process.argv[3] === '--domain-cutover' ? undefined : process.argv[3],
      domainCutover: process.argv[3] === '--domain-cutover',
      disabledUserToken: process.env.TIBU_EDGE_VERIFY_USER_TOKEN,
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
