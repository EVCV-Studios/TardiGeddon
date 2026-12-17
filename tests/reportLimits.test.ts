import { it, expect } from 'vitest';
import { ReportLimits } from '../server/reportLimits';

it('shares report limits across connections and caps concurrent mail', () => {
  const limits = new ReportLimits();
  for (let i = 0; i < 5; i++) expect(limits.allow('a', 'player', 0)).toBe(true);
  expect(limits.allow('b', 'player', 1)).toBe(false);
  expect(limits.allow('a', undefined, 1)).toBe(false);
  expect(limits.allow('a', 'player', 600_000)).toBe(true);
  expect([limits.beginMail(), limits.beginMail(), limits.beginMail()]).toEqual([true, true, false]);
  limits.endMail();
  expect(limits.beginMail()).toBe(true);
});
