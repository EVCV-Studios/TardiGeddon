import { describe, expect, it } from 'vitest';
import { allSetups, playSetup, recordSetup, setupSeed } from '../scripts/videos/record';
import { replayMoments } from '../scripts/videos/scout';
import { decodeWorld } from '../src/net/snapshot';
import { unpackFrames } from '../src/challenge/daily';
import { cleanFrame } from '../src/net/protocol';
import { BTN_LEFT, BTN_RIGHT } from '../src/sim/types';

// The match recorder (scripts/videos/record.ts): full matches of every setup,
// with computer-driven "humans". The saved replay must be the match itself.
describe('video recorder', () => {
  it('covers every mode, style, map and team count, with a different seed for each', () => {
    const all = allSetups(['hvh', 'hvcpu'], ['standard', 'roperace'], ['islands', 'sky'], [2, 3], 1);
    expect(all.length).toBe(2 * (2 * 2 + 2));
    expect(new Set(all.map((s) => setupSeed(s.id, 0))).size).toBe(all.length);
  });

  it('records a whole human vs CPU match that replays exactly, with the person moving after firing', () => {
    const real = Math.random;
    try {
      const [setup] = allSetups(['hvcpu'], ['standard'], ['mainland'], [2], 1);
      const { match, events } = recordSetup(setup);
      expect(match.finished).toBe(true);
      expect(match.setup.verified).toBe(true);
      expect(match.setup.simulated).toBe(true);
      expect(match.setup.players.map((p) => p.control)).toEqual(['human', 'cpu']);
      const world = decodeWorld(match.replay.start);
      expect(world.teams.map((t) => t.cpu)).toEqual([false, true]);
      expect(events.some(([, e]) => e.t === 'fire')).toBe(true);
      expect(replayMoments(match.replay).moments).toEqual(match.moments);
      // Same setup, same match.
      const again = playSetup(setup, 0);
      const first = playSetup(setup, 0);
      expect(again.match.replay).toEqual(first.match.replay);
      expect(unpackFrames(match.replay.frames, cleanFrame)!.some((f) => f.held & (BTN_LEFT | BTN_RIGHT))).toBe(true);
    } finally {
      Math.random = real;
    }
  }, 180_000);

  it('records a human vs human Rope Race', () => {
    const real = Math.random;
    try {
      const [setup] = allSetups(['hvh'], ['roperace'], ['islands'], [2], 1);
      const { match } = recordSetup(setup);
      expect(match.setup.verified).toBe(true);
      expect(match.finished).toBe(true);
      expect(decodeWorld(match.replay.start).teams.every((t) => !t.cpu)).toBe(true);
    } finally {
      Math.random = real;
    }
  }, 180_000);
});
