import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const endpoint = 'https://lxsnktdqjwgiymlakwem.supabase.co/functions/v1/submit-complaint';
const targetId = process.env.TIBU_DEV_COMPLAINT_BUSINESS;
const run = process.env.TIBU_DEV_SMOKE_RUN;
const allowedOrigin = 'https://tibu-app.pages.dev';
if (!/^[a-f0-9-]{36}$/.test(targetId ?? '') || !/^\d+-\d+$/.test(run ?? '')) {
  throw new Error('Supply the approved dev listing UUID and a numeric run-attempt identifier.');
}

const marker = `tibu-complaint-smoke-${run}`;
const email = (actor) => `${marker}-${actor}@example.invalid`;
const report = {
  targetType: 'business', targetId, reason: 'other',
  details: `Synthetic dev complaint ${marker}`, email: email('same'),
};

async function request(body, { method = 'POST', origin = allowedOrigin } = {}) {
  const response = await fetch(endpoint, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, headers: response.headers, body: response.status === 204 ? null : await response.json() };
}

async function rejects(label, expectedStatus, expectedCode, body, options) {
  const result = await request(body, options);
  assert.equal(result.status, expectedStatus, label);
  assert.equal(result.body.code, expectedCode, label);
  assert.equal('id' in result.body, false, label);
  assert.ok(Object.keys(result.body).every((key) => ['code', 'message'].includes(key)), label);
  console.log(`PASS ${label}: HTTP ${result.status}, ${result.body.code}`);
  return result;
}

async function accepts(body) {
  const result = await request(body);
  assert.equal(result.status, 200);
  assert.match(result.body.id, /^[a-f0-9-]{36}$/);
  return result.body.id;
}

console.log(`Cleanup marker: ${marker}`);
const first = { ...report, requestId: randomUUID() };
await rejects('oversized details', 400, 'invalid_complaint', { ...first, details: 'x'.repeat(2001) });
await rejects('oversized body', 400, 'invalid_complaint', { ...first, details: 'x'.repeat(17000) });
await rejects('missing fields', 400, 'invalid_complaint', { requestId: randomUUID() });
await rejects('malformed target', 400, 'invalid_complaint', { ...first, targetId: 'invalid' });
await rejects('unknown target', 404, 'complaint_target_unavailable', { ...first, targetId: randomUUID() });
await rejects('malformed email', 400, 'invalid_complaint', { ...first, email: 'person@' });
await rejects('email header characters', 400, 'invalid_complaint', { ...first, email: 'person@example.invalid\r\nCc: guest@example.invalid' });
await rejects('email with disallowed punctuation', 400, 'invalid_complaint', { ...first, email: "person'()@example.invalid" });
await rejects('GET', 405, 'method', undefined, { method: 'GET' });
const preflight = await request(undefined, { method: 'OPTIONS' });
assert.equal(preflight.status, 204);
assert.equal(preflight.headers.get('access-control-allow-origin'), allowedOrigin);
for (const method of ['OPTIONS', 'POST']) {
  const result = await rejects(`unexpected origin ${method}`, 403, 'origin_not_allowed', first, {
    method, origin: 'https://unexpected.example.invalid',
  });
  assert.equal(result.headers.get('access-control-allow-origin'), null);
}

const original = await accepts(first);
assert.equal(await accepts(first), original);
for (let count = 2; count <= 5; count++) await accepts({ ...report, requestId: randomUUID() });
const limited = await rejects('sixth report from one guest', 429, 'complaint_rate_limited', { ...report, requestId: randomUUID() });
assert.match(limited.body.message, /try again in an hour/i);
assert.equal(limited.headers.get('retry-after'), '3600');
assert.equal(await accepts(first), original);
console.log('PASS repeated idempotency key returns the original ID before and after the guest rate limit');

for (let count = 6; count <= 20; count++) {
  await accepts({ ...report, email: email(count), requestId: randomUUID() });
}
await rejects('twenty-first report from one network with a fresh guest email', 429, 'complaint_rate_limited', {
  ...report, email: email(21), requestId: randomUUID(),
});
