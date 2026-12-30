import { afterEach, describe, expect, it, vi } from 'vitest';
import { authLink, createAuthLink } from './authLink.js';
import { resendConfirmation, sendPasswordReset, updatePassword } from './auth.js';

const auth = vi.hoisted(() => ({
  getSession: vi.fn(), updateUser: vi.fn(), resetPasswordForEmail: vi.fn(), resend: vi.fn(),
}));
vi.mock('./client.js', () => ({ getSupabase: () => ({ auth }) }));

const user = { id: 'fixture' };
const session = { access_token: 'sample', expires_at: 2_000_000_000, user };
const url = (page, type) => new URL(`https://example.invalid/${page}#access_token=sample&refresh_token=test&type=${type}`);

afterEach(() => {
  authLink.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('email links', () => {
  it('requires a local link as well as an SDK event', () => {
    const gate = createAuthLink();
    expect(gate.observe(session, 'SIGNED_IN')).toBeNull();
    expect(gate.observe(session, 'PASSWORD_RECOVERY')).toBeNull();
    expect(gate.capture(url('auth/callback', 'signup'))).toBe(true);
    expect(gate.observe(session, 'INITIAL_SESSION')).toEqual({ kind: 'pending' });
    expect(gate.observe(session, 'SIGNED_IN')).toEqual({
      kind: 'SIGNED_IN', userId: user.id, until: session.expires_at * 1000,
    });
    expect(gate.permits(session)).toBe(false);
    expect(gate.observe(null, 'SIGNED_OUT')).toBeNull();
  });

  it('rejects a wrong link type, provider error and missing credentials', () => {
    const gate = createAuthLink();
    expect(gate.capture(url('auth/callback', 'recovery'))).toBe(false);
    expect(gate.capture(url('reset-password', 'signup'))).toBe(false);
    expect(gate.capture(new URL('https://example.invalid/reset-password?type=recovery'))).toBe(false);
    expect(gate.capture(url('reset-password?error_code=otp_expired', 'recovery'))).toBe(false);
  });

  it('rejects expired links and other sessions, even on the same account', () => {
    for (const change of [{ expires_at: 1 }, { access_token: 'other' }]) {
      const gate = createAuthLink();
      gate.capture(url('reset-password', 'recovery'));
      expect(gate.observe({ ...session, ...change }, 'PASSWORD_RECOVERY')).toBeNull();
      expect(gate.permits(session)).toBe(false);
    }
  });

  it('checks the current account again before changing a password', async () => {
    authLink.capture(url('reset-password', 'recovery'));
    authLink.observe(session, 'PASSWORD_RECOVERY');
    auth.getSession.mockResolvedValue({ data: { session: { ...session, user: { id: 'other' } } } });
    await expect(updatePassword('sample')).rejects.toMatchObject({ code: 'validation' });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('consumes a recovery only after a successful update', async () => {
    authLink.capture(url('reset-password', 'recovery'));
    authLink.observe(session, 'PASSWORD_RECOVERY');
    auth.getSession.mockResolvedValue({ data: { session } });
    auth.updateUser.mockResolvedValueOnce({ error: { code: 'weak_password', status: 422 } })
      .mockResolvedValueOnce({ error: null });
    await expect(updatePassword('weak')).rejects.toMatchObject({ code: 'validation' });
    await updatePassword('sample');
    expect(auth.updateUser).toHaveBeenLastCalledWith({ password: 'sample' });
    await expect(updatePassword('sample')).rejects.toMatchObject({ code: 'validation' });
    expect(auth.updateUser).toHaveBeenCalledTimes(2);
  });

  it('drops recovery authority on events outside the reset screen', () => {
    const gate = createAuthLink();
    gate.capture(url('reset-password', 'recovery'));
    gate.observe(session, 'PASSWORD_RECOVERY');
    vi.stubGlobal('location', { pathname: '/' });
    expect(gate.observe(session, 'SIGNED_IN')).toBeNull();
    expect(gate.permits(session)).toBe(false);
  });

  it('never initiates a dev email to a production origin', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://lxsnktdqjwgiymlakwem.supabase.co');
    vi.stubEnv('VITE_SITE_URL', 'https://thetibu.in');
    vi.stubGlobal('location', { origin: 'https://dev.thetibu.in' });
    await expect(resendConfirmation('a@example.invalid')).rejects.toMatchObject({ code: 'config' });
    await expect(sendPasswordReset('a@example.invalid')).rejects.toMatchObject({ code: 'config' });
    expect(auth.resend).not.toHaveBeenCalled();
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});
