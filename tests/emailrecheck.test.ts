// The confirm link often opens in the browser, not the app: coming back to the
// app (or tab) asks the server again, but only while the email is unconfirmed.
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/net/client', () => ({ serverUrl: () => 'ws://test.local', setTicketSource: () => undefined }));

const me = (emailVerified: boolean) => ({
  user: { id: 'u1', name: 'Tardi', email: 'a@b.c', emailVerified, createdAt: '2026-12-01T00:00:00Z' },
  owned: [],
  wallet: { coins: 0, slime: 0 },
});

function serve(...answers: unknown[]) {
  const fetch = vi.fn(async () => new Response(JSON.stringify(answers.length > 1 ? answers.shift() : answers[0]), { headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('recheckEmailConfirmed', () => {
  it('asks again while unconfirmed and sees the confirmation made elsewhere', async () => {
    const fetch = serve(me(false), me(true));
    const s = await import('../src/account/session');
    await s.refreshAccount();
    expect(s.account().me?.user?.emailVerified).toBe(false);
    expect(await s.recheckEmailConfirmed()).toBe(true);
    expect(s.account().me?.user?.emailVerified).toBe(true);
    // Confirmed now: no more calls.
    expect(await s.recheckEmailConfirmed()).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('shares one request when the app and the tab both come back at once', async () => {
    const fetch = serve(me(false));
    const s = await import('../src/account/session');
    await s.refreshAccount();
    const [a, b] = await Promise.all([s.recheckEmailConfirmed(), s.recheckEmailConfirmed()]);
    expect([a, b]).toEqual([false, false]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does nothing when signed out', async () => {
    const fetch = serve({ user: null, owned: [], wallet: { coins: 0, slime: 0 } });
    const s = await import('../src/account/session');
    await s.refreshAccount();
    expect(await s.recheckEmailConfirmed()).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
