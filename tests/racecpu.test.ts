import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWorld, tick } from '../src/sim/world';
import { presetScheme } from '../src/sim/schemes';
import { CpuPlayer, type CpuSkill } from '../src/ai/cpu';
import { TICK_RATE, type SimEvent } from '../src/sim/types';
import { runUntilPhase } from './helpers';

const median = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/** One CPU go round a Rope Race course: seconds to the flag, or -1. */
function cpuRace(seed: number, skill: CpuSkill = 'perfect'): number {
  const s = createWorld({ seed, teams: [{ name: 'A', color: 1, cpu: true }, { name: 'B', color: 2, cpu: true }], scheme: presetScheme('roperace') });
  runUntilPhase(s, 'aim');
  const cpu = new CpuPlayer(skill, Infinity);
  const start = s.tick;
  const ev: SimEvent[] = [];
  for (let i = 0; i < s.scheme.turnTime * TICK_RATE + 10 && s.turn.phase === 'aim'; i++) {
    ev.length = 0;
    tick(s, cpu.next(s), ev);
    if (ev.some((e) => e.t === 'finish')) return (s.tick - start) / TICK_RATE;
  }
  return -1;
}

/** The same "random" numbers every run (mulberry32): the CPU rolls dice, and six races are too few to judge by luck. */
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Rope Race CPU', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockImplementation(seededRandom(1));
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ropes its way to the finish line, mines and all, on nearly every course', () => {
    const times: number[] = [];
    for (let seed = 1; seed <= 12; seed++) times.push(cpuRace(seed * 7919));
    const done = times.filter((t) => t >= 0);
    expect(done.length).toBeGreaterThanOrEqual(10);
    expect(done.reduce((a, b) => a + b, 0) / done.length).toBeLessThan(40);
  }, 120000);

  it('races like a person: not in the seconds a perfect run takes, Expert quicker than Normal, and both get there in time', () => {
    const normal: number[] = [];
    const expert: number[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      normal.push(cpuRace(seed * 7919, 'normal'));
      expert.push(cpuRace(seed * 7919, 'perfect'));
    }
    expect(normal.every((t) => t > 0)).toBe(true);
    expect(expert.every((t) => t > 0)).toBe(true);
    // Normal takes a while (median ~28 s); nothing finishes in the few seconds a perfect run takes.
    expect(median(normal)).toBeGreaterThan(22);
    expect(Math.min(...normal)).toBeGreaterThan(10);
    expect(median(expert)).toBeLessThan(median(normal));
    expect(Math.min(...expert)).toBeGreaterThan(5);
  }, 180000);

  // Slow: RACE_CALIBRATE=1 npx vitest run tests/racecpu.test.ts. Prints the time each skill takes round many courses.
  it.skipIf(!process.env.RACE_CALIBRATE)('calibration: median finish time by skill', () => {
    const want: Record<string, [number, number]> = { beginner: [36, 52], easy: [31, 44], normal: [24, 35], hard: [18, 29], perfect: [13, 22] };
    const lines: string[] = [];
    for (const skill of ['beginner', 'easy', 'normal', 'hard', 'perfect'] as const) {
      const times: number[] = [];
      let missed = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const t = cpuRace(seed * 7919, skill);
        if (t < 0) missed++;
        else times.push(t);
      }
      const sorted = [...times].sort((a, b) => a - b);
      lines.push(`${skill}: median ${median(times).toFixed(1)} s, p10 ${sorted[Math.floor(sorted.length * 0.1)].toFixed(1)}, p90 ${sorted[Math.floor(sorted.length * 0.9)].toFixed(1)}, missed ${missed}/40`);
      expect(missed).toBeLessThanOrEqual(1);
      expect(median(times)).toBeGreaterThanOrEqual(want[skill][0]);
      expect(median(times)).toBeLessThanOrEqual(want[skill][1]);
    }
    console.log(lines.join(String.fromCharCode(10)));
  }, 900000);
});
