// Links on posters and posts: tardigeddon.com/go/<name> (site/public/_redirects
// sends it here). Each visit is counted as an anonymous daily total ("3 scans
// of the poster today, 2 sent to the App Store"; docs/USAGE.md) and sent on:
// phones and tablets to their app store, everyone else to the website.
//
// The store links carry the poster's name, so the stores' own reports show
// the downloads that followed: Play Console's acquisition reports read the
// `utm_source` in `referrer`, App Store Connect's App Analytics reads `ct`
// (once APP_STORE_PROVIDER_TOKEN is filled in).

import type { IncomingMessage, ServerResponse } from 'node:http';
import { APPS, APP_STORE_PROVIDER_TOKEN, mobileOs } from '../src/apps';
import { USAGE_LINKS, type UsageDetail } from '../src/usage/catalog';

export type LinkName = (typeof USAGE_LINKS)[number];

const SITE = 'https://tardigeddon.com/';

export function isLinkName(x: string): x is LinkName {
  return (USAGE_LINKS as readonly string[]).includes(x);
}

/** Where a link sends this browser, and which way that counts as. `from` null: an unknown name, sent to the website uncounted. */
export function linkTarget(from: LinkName | null, userAgent: string, apps = APPS, providerToken = APP_STORE_PROVIDER_TOKEN): { to: UsageDetail<'link'>['to']; url: string } {
  // A server can't see touch points, so an iPad asking for the desktop site goes to the website (which offers the app).
  const os = mobileOs({ userAgent, maxTouchPoints: 0 });
  if (from && os === 'android' && apps.android.live) {
    const referrer = `utm_source=${from}&utm_medium=qr&utm_campaign=posters`;
    return { to: 'play', url: `${apps.android.url}&referrer=${encodeURIComponent(referrer)}` };
  }
  if (from && os === 'ios' && apps.ios.live) {
    const q = new URLSearchParams({ ...(providerToken ? { pt: providerToken } : {}), ct: from, mt: '8' });
    return { to: 'appstore', url: `${apps.ios.url}?${q}` };
  }
  return { to: 'web', url: SITE };
}

/**
 * Answer GET /go/<name>: count it (unless the browser asks not to be tracked)
 * and redirect. Never reads or keeps the address, a cookie or the browser's
 * details beyond which store to send it to. Returns false for other paths.
 */
export function handleLink(req: IncomingMessage, res: ServerResponse, count: ((detail: UsageDetail<'link'>) => void) | null): boolean {
  const path = (req.url ?? '').split('?')[0];
  const m = /^\/go\/([a-z0-9-]{1,32})\/?$/.exec(path);
  if (!m) return false;
  const from = isLinkName(m[1]) ? m[1] : null;
  const target = linkTarget(from, req.headers['user-agent'] ?? '');
  // Global Privacy Control and Do Not Track: sent on, not counted (like the game's own counts).
  const optedOut = req.headers['sec-gpc'] === '1' || req.headers.dnt === '1';
  // Link previews (Facebook, WhatsApp…) and HEAD requests fetch it without a person behind them.
  const bot = req.method !== 'GET' || /bot|crawl|spider|facebookexternalhit|preview|slurp|whatsapp/i.test(req.headers['user-agent'] ?? '');
  if (from && count && !optedOut && !bot) count({ from, to: target.to });
  res.writeHead(302, { location: target.url, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  res.end();
  return true;
}
