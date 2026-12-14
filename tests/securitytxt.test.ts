import { describe, expect, it } from 'vitest';
import { securityTxt } from '../site/securityTxt';

describe('security.txt', () => {
  const now = new Date('2026-12-14T12:34:56.789Z');
  const field = (name: string) => securityTxt(now).split('\n').filter((l) => l.startsWith(`${name}: `)).map((l) => l.slice(name.length + 2));

  it('says where to report a security problem', () => {
    expect(field('Contact')).toEqual(['mailto:support@tardigeddon.com']);
    expect(field('Canonical')).toEqual(['https://tardigeddon.com/.well-known/security.txt']);
  });

  it('has one end date, in the future and under a year away (RFC 9116)', () => {
    expect(field('Expires')).toEqual(['2027-11-09T12:34:56Z']);
    const days = (Date.parse(field('Expires')[0]) - now.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(300);
    expect(days).toBeLessThan(365);
  });
});
