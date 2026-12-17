import { expect, it } from 'vitest';
import { publicAuthPath, gameOrigins } from '../server/access';

it('delegates only game auth routes and callbacks', () => {
  expect(publicAuthPath('/api/auth/callback/google')).toBe(true);
  expect(publicAuthPath('/api/auth/reset-password/abc')).toBe(true);
  expect(publicAuthPath('/api/auth/one-time-token/verify')).toBe(false);
  expect(publicAuthPath('/api/auth/other')).toBe(false);
});

it('allows exact website and app origins, with local ports only in development', () => {
  const origins = gameOrigins({ NODE_ENV: 'production', GAME_URL: 'https://game.example.org/', TRUSTED_ORIGINS: ' https://demo.example.org ' });
  for (const origin of ['https://game.example.org', 'https://demo.example.org', 'capacitor://app.tardigeddon.com', 'https://app.tardigeddon.com']) expect(origins.has(origin)).toBe(true);
  for (const origin of ['null', '', 'https://example.org', 'http://localhost:4173']) expect(origins.has(origin)).toBe(false);
  expect(gameOrigins({}).has('http://localhost:4173')).toBe(true);
});
