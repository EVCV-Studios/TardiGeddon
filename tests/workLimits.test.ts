import { expect, it } from 'vitest';
import { SocketWork, terrainAvailable } from '../server/workLimits';
import type { Room } from '../server/room';
import { submitRun } from '../server/checkWorker';

it('charges shared lookup and byte limits across connections', () => {
  const work = new SocketWork();
  for (let i = 0; i < 4; i++) expect(work.begin('a')).toBe(true);
  expect(work.begin('a')).toBe(false);
  work.finish('a');
  expect(work.begin('a')).toBe(true);
  expect(work.accept('a', 512 * 1024, 0)).toBe(true);
  expect(work.accept('a', 1, 5)).toBe(false);
  expect(work.accept('a', 1, 1000)).toBe(true);
});

it('counts live terrain and frees capacity on completion', () => {
  const room = { world: { terrain: { mask: { byteLength: 6_000_000 } } } } as Room;
  expect(terrainAvailable(Array(16).fill(room))).toBe(false);
  expect(terrainAvailable([room])).toBe(true);
});

it('runs one isolated replay and refuses to queue another', async () => {
  const first = submitRun('targets', '2026-12-01', [-1]);
  expect(submitRun('targets', '2026-12-01', [-1])).toBeNull();
  expect((await first)?.result.done).toBe(false);
}, 15000);
