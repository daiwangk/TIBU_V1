import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const userId = '00000000-0000-4000-8000-000000000001';
const anotherId = '00000000-0000-4000-8000-000000000002';
const email = 'account@example.invalid';
const url = 'https://backend.example.invalid';
let handle;
let calls;
let objects;
let failStorage;
let lastAdmin;
let rateScope;
let deletionEnabled;

function request(input = { confirmation: 'DELETE', password: 'correct' }, authorization = 'Bearer caller-token') {
  return handle(new Request(url + '/functions/v1/delete-account', {
    method: 'POST',
    headers: {
      Origin: 'https://tibu-app.pages.dev',
      ...(authorization ? { Authorization: authorization } : {}),
    },
    body: JSON.stringify(input),
  }));
}

beforeEach(async () => {
  vi.resetModules();
  calls = [];
  objects = [{ bucket: 'avatars', object_name: userId + '/profile.webp' }];
  failStorage = false;
  lastAdmin = false;
  rateScope = '';
  deletionEnabled = 'true';
  vi.stubGlobal('Deno', {
    env: {
      get: (key) => ({
        SUPABASE_URL: url,
        SUPABASE_SERVICE_ROLE_KEY: 'fixture-key',
        SUPABASE_ANON_KEY: 'fixture-key',
        ACCOUNT_DELETION_ENABLED: deletionEnabled,
        CORS_ALLOWED_ORIGIN: 'https://tibu-app.pages.dev',
      })[key],
    },
    serve: (handler) => { handle = handler; },
  });
  vi.stubGlobal('fetch', vi.fn(async (resource, { headers, method, body } = {}) => {
    const path = new URL(resource).pathname;
    const input = body ? JSON.parse(body) : null;
    if (path === '/rest/v1/rpc/take_account_deletion_attempt') {
      expect(['account', 'network']).toContain(input.p_scope);
      expect(input.p_fingerprint).toMatch(/^[0-9a-f]{64}$/);
      return Response.json(input.p_scope === rateScope ? 90 : 0);
    }
    calls.push(path);
    if (path === '/auth/v1/user') {
      return headers.Authorization === 'Bearer caller-token'
        ? Response.json({ id: userId, email })
        : Response.json({}, { status: 401 });
    }
    if (path === '/auth/v1/token') {
      expect(input.email).toBe(email);
      if (input.password !== 'correct') return Response.json({}, { status: 400 });
      return Response.json({ user: { id: userId }, access_token: 'proof-token' });
    }
    if (path === '/auth/v1/logout') {
      expect(headers.Authorization).toBe('Bearer proof-token');
      return new Response(null, { status: 204 });
    }
    if (path === '/rest/v1/rpc/begin_account_deletion') {
      expect(input).toEqual({ p_user: userId });
      return lastAdmin
        ? Response.json({ code: '23514', message: 'last_admin' }, { status: 400 })
        : new Response(null, { status: 204 });
    }
    if (path === '/rest/v1/rpc/account_deletion_objects') {
      expect(input).toEqual({ p_user: userId });
      return Response.json(objects);
    }
    if (path === '/storage/v1/object/avatars') {
      expect(method).toBe('DELETE');
      expect(input).toEqual({ prefixes: [userId + '/profile.webp'] });
      if (failStorage) return Response.json({}, { status: 503 });
      objects = [];
      return Response.json([]);
    }
    if (path === '/auth/v1/admin/users/' + userId) {
      expect(method).toBe('DELETE');
      expect(objects).toEqual([]);
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected request: ' + path);
  }));
  await import('../functions/delete-account/index.ts');
});

afterEach(() => vi.unstubAllGlobals());

describe('delete-account Edge handler', () => {
  it('rejects unauthenticated calls before the disabled check without upstream work', async () => {
    deletionEnabled = undefined;
    const result = await request(undefined, '');
    expect(result.status).toBe(401);
    expect(await result.json()).toEqual({ code: 'auth_required' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects an invalid bearer while disabled and only reads Auth', async () => {
    deletionEnabled = undefined;
    const result = await request(undefined, 'Bearer invalid-token');
    expect(result.status).toBe(401);
    expect(await result.json()).toEqual({ code: 'auth_required' });
    expect(calls).toEqual(['/auth/v1/user']);
    expect(fetch.mock.calls[0][1].method).toBeUndefined();
  });

  it('returns the disabled response to an authenticated caller without writing', async () => {
    deletionEnabled = undefined;
    const result = await request();
    expect(result.status).toBe(404);
    expect(await result.json()).toEqual({ code: 'unavailable' });
    expect(calls).toEqual(['/auth/v1/user']);
    expect(fetch.mock.calls[0][1].method).toBeUndefined();
  });

  it('throttles the account before checking its password', async () => {
    rateScope = 'account';
    const result = await request();
    expect(result.status).toBe(429);
    expect(result.headers.get('Retry-After')).toBe('90');
    expect(calls).toEqual(['/auth/v1/user']);
  });

  it('rejects unauthenticated and wrong-password attempts before deleting anything', async () => {
    expect((await request(undefined, '')).status).toBe(401);
    expect((await request(undefined, 'Bearer other-token')).status).toBe(401);
    expect((await request({ confirmation: 'DELETE', password: 'incorrect' })).status).toBe(403);
    expect(calls).toEqual(['/auth/v1/user', '/auth/v1/user', '/auth/v1/token']);
  });

  it('rejects a supplied target or an incomplete confirmation', async () => {
    expect((await request({ confirmation: 'DELETE', password: 'correct', userId: anotherId })).status).toBe(400);
    expect((await request({ confirmation: 'delete', password: 'correct' })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('preserves the last admin and does not start media cleanup', async () => {
    lastAdmin = true;
    const result = await request();
    expect(result.status).toBe(409);
    expect(await result.json()).toEqual({ code: 'last_admin' });
    expect(calls.at(-1)).toBe('/rest/v1/rpc/begin_account_deletion');
  });

  it('resumes after failed Storage cleanup and deletes Auth only after Storage succeeds', async () => {
    failStorage = true;
    const failure = await request();
    expect(failure.status).toBe(503);
    expect(await failure.json()).toEqual({ code: 'retry' });
    expect(calls.at(-1)).toBe('/storage/v1/object/avatars');
    failStorage = false;
    const success = await request();
    expect(success.status).toBe(200);
    expect(await success.json()).toEqual({ code: 'deleted' });
    expect(calls.at(-1)).toBe('/auth/v1/admin/users/' + userId);
  });

  it('keeps credentials and identifiers out of console output and response bodies', async () => {
    const writes = ['log', 'info', 'warn', 'error', 'debug', 'trace'].map((method) => (
      vi.spyOn(console, method).mockImplementation(() => {})
    ));
    try {
      const wrongPassword = await request({ confirmation: 'DELETE', password: 'incorrect' });
      expect(await wrongPassword.json()).toEqual({ code: 'incorrect_password' });
      failStorage = true;
      const interrupted = await request();
      expect(await interrupted.json()).toEqual({ code: 'retry' });
      failStorage = false;
      const success = await request();
      expect(await success.json()).toEqual({ code: 'deleted' });
      for (const write of writes) expect(write).not.toHaveBeenCalled();
    } finally {
      for (const write of writes) write.mockRestore();
    }
  });

});
