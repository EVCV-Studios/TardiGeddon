import { describe, expect, it } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleLink, linkTarget } from '../server/links';
import { usageCounter } from '../server/usage';
import { usageDetail, validUsage } from '../src/usage/catalog';
import { isWeaponId } from '../src/sim/weapons';
import { APPS } from '../src/apps';
import type { Pool } from 'pg';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function call(url: string, headers: Record<string, string> = {}, method = 'GET') {
  const counted: unknown[] = [];
  let status = 0;
  let head: Record<string, string> = {};
  const res = {
    writeHead(s: number, h: Record<string, string>) { status = s; head = h; return res; },
    end() {},
  } as unknown as ServerResponse;
  const handled = handleLink({ url, method, headers } as IncomingMessage, res, (d) => counted.push(d));
  return { handled, status, location: head.location, counted };
}

describe('poster links (tardigeddon.com/go/…)', () => {
  it('sends phones to their store, tagged with the poster, and computers to the website', () => {
    const ios = linkTarget('poster', IPHONE, APPS, 'P123');
    expect(ios.to).toBe('appstore');
    expect(ios.url).toBe(`${APPS.ios.url}?pt=P123&ct=poster&mt=8`);
    const play = linkTarget('facebook', ANDROID);
    expect(play.to).toBe('play');
    expect(new URL(play.url).searchParams.get('referrer')).toBe('utm_source=facebook&utm_medium=qr&utm_campaign=posters');
    expect(new URL(play.url).searchParams.get('id')).toBe('com.tardigeddon.app');
    expect(linkTarget('poster', DESKTOP)).toEqual({ to: 'web', url: 'https://tardigeddon.com/' });
  });

  it('sends phones to the website while their app is not out', () => {
    const notYet = { ...APPS, ios: { ...APPS.ios, live: false } };
    expect(linkTarget('poster', IPHONE, notYet).to).toBe('web');
  });

  it('counts a scan and redirects', () => {
    const r = call('/go/poster', { 'user-agent': ANDROID });
    expect(r.handled).toBe(true);
    expect(r.status).toBe(302);
    expect(r.location).toContain('play.google.com');
    expect(r.counted).toEqual([{ from: 'poster', to: 'play' }]);
    expect(call('/go/facebook/?x=1', { 'user-agent': IPHONE }).counted).toEqual([{ from: 'facebook', to: 'appstore' }]);
  });

  it('leaves other paths alone', () => {
    expect(call('/api/me').handled).toBe(false);
    expect(call('/go').handled).toBe(false);
    expect(call('/go/a/b').handled).toBe(false);
  });

  it("doesn't count unknown names, bots, HEAD requests or browsers asking not to be tracked, but still redirects", () => {
    for (const r of [
      call('/go/someone-else', { 'user-agent': IPHONE }),
      call('/go/poster', { 'user-agent': 'facebookexternalhit/1.1' }),
      call('/go/poster', { 'user-agent': IPHONE }, 'HEAD'),
      call('/go/poster', { 'user-agent': IPHONE, 'sec-gpc': '1' }),
      call('/go/poster', { 'user-agent': IPHONE, dnt: '1' }),
    ]) {
      expect(r.status).toBe(302);
      expect(r.counted).toEqual([]);
    }
    expect(call('/go/someone-else', { 'user-agent': IPHONE }).location).toBe('https://tardigeddon.com/');
  });

  it('is in the catalogue, but only the server may count it', () => {
    const x = { e: 'link', d: usageDetail('link', { from: 'poster', to: 'web' }), n: 1 };
    expect(validUsage(x, isWeaponId)).toBe(true);
    expect(validUsage({ ...x, d: 'from=Sam&to=web' }, isWeaponId)).toBe(false);
    const counter = usageCounter({ query: async () => ({ rows: [] }) } as unknown as Pool);
    try {
      expect(counter.add({ entries: [x] })).toBe(0);
    } finally {
      counter.close();
    }
  });
});
