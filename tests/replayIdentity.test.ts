import { expect, it } from 'vitest';
import { checkRun } from '../server/challenges';

it('identifies the same simulation across ignored start controls', () => {
  const idle = checkRun('targets', '2026-12-01', [-10])!;
  const equivalent = checkRun('targets', '2026-12-01', [[1, 0], -9])!;
  expect(equivalent.legacy).not.toBe(idle.legacy);
  expect(equivalent.digest).toBe(idle.digest);
});
