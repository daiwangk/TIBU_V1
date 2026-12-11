import { createOriginCheck } from '../_shared/cors.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const allowsOrigin = createOriginCheck(
  Deno.env.get('CORS_ALLOWED_ORIGIN'),
  Deno.env.get('CORS_ALLOWED_ORIGIN_PATTERN'),
);
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const serviceHeaders = {
  apikey: serviceKey,
  Authorization: 'Bearer ' + serviceKey,
  'Content-Type': 'application/json',
};
const encoder = new TextEncoder();
const hmacKey = crypto.subtle.importKey('raw', encoder.encode(serviceKey),
  { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

async function boundedJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing request body');
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      throw new Error('Request too large');
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}

function serviceRequest(path: string, method: string, body?: unknown) {
  return fetch(url + path, {
    method, headers: serviceHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
}

async function limit(scope: 'network' | 'account', value: string) {
  const input = encoder.encode('delete-account:' + scope + ':' + value);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey, input));
  const fingerprint = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const result = await serviceRequest('/rest/v1/rpc/take_account_deletion_attempt', 'POST', {
    p_scope: scope, p_fingerprint: fingerprint,
  });
  if (!result.ok) throw new Error('Rate limit unavailable');
  return await result.json() as number;
}

async function removeAccountObjects(userId: string) {
  // Limit work per request. The list reflects confirmed removals on every call.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await serviceRequest('/rest/v1/rpc/account_deletion_objects', 'POST', { p_user: userId });
    if (!response.ok) return false;
    const objects: { bucket: string; object_name: string }[] = await response.json();
    if (objects.length === 0) return true;

    const byBucket = new Map<string, string[]>();
    for (const { bucket, object_name } of objects) {
      if (!byBucket.has(bucket)) byBucket.set(bucket, []);
      byBucket.get(bucket)!.push(object_name);
    }
    for (const [bucket, prefixes] of byBucket) {
      const removal = await serviceRequest('/storage/v1/object/' + encodeURIComponent(bucket), 'DELETE', { prefixes });
      if (!removal.ok) return false;
      await removal.body?.cancel();
    }
  }
  return false;
}

async function authenticateCaller(bearer: string) {
  const response = await fetch(url + '/auth/v1/user', {
    headers: { apikey: anonKey, Authorization: bearer },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    return response.status >= 500
      ? { status: 503, error: 'retry' } as const
      : { status: 401, error: 'auth_required' } as const;
  }
  const { id, email } = await response.json();
  if (typeof id !== 'string' || !uuid.test(id) || typeof email !== 'string') {
    return { status: 401, error: 'auth_required' } as const;
  }
  return { id, email } as const;
}

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  const headers = new Headers({
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  });
  const reply = (status: number, code: string) => Response.json({ code }, { status, headers });
  const limited = (seconds: number) => {
    headers.set('Retry-After', String(seconds));
    return reply(429, 'rate_limited');
  };
  if (!allowsOrigin(origin)) return reply(403, 'origin_not_allowed');
  if (origin) headers.set('Access-Control-Allow-Origin', origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const enabled = Deno.env.get('ACCOUNT_DELETION_ENABLED') === 'true';
  if (enabled && request.method !== 'POST') {
    headers.set('Allow', 'POST, OPTIONS');
    return reply(405, 'method_not_allowed');
  }
  const bearer = request.headers.get('Authorization');
  if (!bearer?.startsWith('Bearer ')) return reply(401, 'auth_required');

  try {
    if (!enabled) {
      const caller = await authenticateCaller(bearer);
      if ('error' in caller) return reply(caller.status, caller.error);
      return reply(404, 'unavailable');
    }

    const forwarded = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
    const network = request.headers.get('cf-connecting-ip') ?? forwarded ?? 'unknown';
    const networkDelay = await limit('network', network);
    if (networkDelay > 0) return limited(networkDelay);
    let input;
    try {
      input = await boundedJson(request);
    } catch {
      return reply(400, 'invalid_confirmation');
    }
    if (!input || typeof input !== 'object' || Object.keys(input).length !== 2
      || input.confirmation !== 'DELETE' || typeof input.password !== 'string'
      || !input.password || input.password.length > 1024) {
      return reply(400, 'invalid_confirmation');
    }

    const caller = await authenticateCaller(bearer);
    if ('error' in caller) return reply(caller.status, caller.error);
    const { id, email } = caller;
    const accountDelay = await limit('account', id);
    if (accountDelay > 0) return limited(accountDelay);

    const proof = await fetch(url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: input.password }),
      signal: AbortSignal.timeout(10_000),
    });
    if (proof.status === 429) return limited(900);
    if (proof.status >= 500) return reply(503, 'retry');
    if (!proof.ok) return reply(403, 'incorrect_password');
    const { user, access_token: proofToken } = await proof.json();
    if (user?.id !== id || typeof proofToken !== 'string') return reply(403, 'incorrect_password');

    // Revoke only the session created to check the password. The caller
    // stays signed in so they can resume if cleanup is interrupted.
    const proofSignOut = await fetch(url + '/auth/v1/logout?scope=local', {
      method: 'POST',
      headers: { apikey: anonKey, Authorization: 'Bearer ' + proofToken },
      signal: AbortSignal.timeout(10_000),
    });
    if (!proofSignOut.ok) return reply(503, 'retry');

    const begin = await serviceRequest('/rest/v1/rpc/begin_account_deletion', 'POST', { p_user: id });
    if (!begin.ok) {
      const error = await begin.json();
      if (error.code === '23514' && error.message === 'last_admin') return reply(409, 'last_admin');
      if (error.code === 'P0002') {
        const current = await serviceRequest('/auth/v1/admin/users/' + id, 'GET');
        if (current.status === 404) return reply(200, 'deleted');
      }
      return reply(503, 'retry');
    }
    if (!await removeAccountObjects(id)) return reply(503, 'retry');

    const deleteAuth = await serviceRequest('/auth/v1/admin/users/' + id, 'DELETE');
    if (!deleteAuth.ok && deleteAuth.status !== 404) return reply(503, 'retry');
    return reply(200, 'deleted');
  } catch {
    return reply(503, 'retry');
  }
});

