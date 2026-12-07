const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const reasons = new Set(['misleading', 'rights', 'abuse', 'unsafe', 'other']);
const targets = new Set(['product', 'business', 'thread']);
const guestEmail = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const pagesOrigin = /^https:\/\/(?:[a-z0-9-]+\.)?tibu-app\.pages\.dev$/;
const localOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/;
const onDev = new URL(url).hostname === 'lxsnktdqjwgiymlakwem.supabase.co';
const cors = {
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
  'Cache-Control': 'no-store',
};
const encoder = new TextEncoder();

function validUuid(value: unknown) {
  return typeof value === 'string' && uuid.test(value);
}

async function fingerprint(value: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(serviceKey),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const result = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
  return Array.from(result, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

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
    if (size > 16_384) {
      await reader.cancel();
      throw new Error('Request too large');
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  const allowed = !origin || pagesOrigin.test(origin) || (onDev && localOrigin.test(origin));
  const headers = new Headers(cors);
  if (origin && allowed) headers.set('Access-Control-Allow-Origin', origin);
  function reply(status: number, body: Record<string, string>) {
    return Response.json(body, { status, headers });
  }
  if (!allowed) return reply(403, { code: 'origin_not_allowed' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') {
    headers.set('Allow', 'POST, OPTIONS');
    return reply(405, { code: 'method' });
  }

  try {
    let input;
    try { input = await boundedJson(request); } catch { return reply(400, { code: 'invalid_complaint' }); }
    if (!input || !validUuid(input.requestId) || !validUuid(input.targetId)
      || !targets.has(input.targetType) || !reasons.has(input.reason)
      || typeof input.details !== 'string' || !input.details.trim() || input.details.trim().length > 2000) {
      return reply(400, { code: 'invalid_complaint' });
    }

    const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    let reporter: string | null = null;
    if (token && token !== anonKey) {
      const auth = await fetch(url + '/auth/v1/user', {
        headers: { apikey: anonKey, Authorization: 'Bearer ' + token },
      });
      if (!auth.ok) return reply(auth.status >= 500 ? 503 : 401, { code: 'auth_required' });
      reporter = (await auth.json()).id;
      if (!validUuid(reporter)) return reply(401, { code: 'auth_required' });
    }

    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (!reporter && (email.length > 254 || !guestEmail.test(email))) {
      return reply(400, { code: 'invalid_complaint' });
    }
    if (!reporter && input.targetType === 'thread') return reply(401, { code: 'auth_required' });

    const forwarded = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
    const ip = request.headers.get('cf-connecting-ip') ?? forwarded ?? 'unknown';
    const [actorKey, ipKey] = await Promise.all([
      fingerprint(reporter ? 'user:' + reporter : 'guest:' + email),
      fingerprint('ip:' + ip),
    ]);
    const result = await fetch(url + '/rest/v1/rpc/submit_complaint', {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_reporter: reporter, p_email: reporter ? null : email, p_target_type: input.targetType,
        p_target_id: input.targetId, p_reason: input.reason, p_details: input.details,
        p_actor_key: actorKey, p_ip_key: ipKey, p_request: input.requestId,
      }),
    });
    const data = await result.json();
    if (result.ok) return reply(200, { id: data });
    if (data.message === 'complaint_rate_limited') {
      headers.set('Retry-After', '3600');
      return reply(429, { code: 'complaint_rate_limited', message: 'Too many reports. Please try again in an hour.' });
    }
    if (data.code === 'P0002') return reply(404, { code: 'complaint_target_unavailable' });
    if (data.code === '22023' || data.code === '23514') return reply(400, { code: 'invalid_complaint' });
    return reply(503, { code: 'complaint_unavailable' });
  } catch {
    return reply(503, { code: 'complaint_unavailable' });
  }
});
