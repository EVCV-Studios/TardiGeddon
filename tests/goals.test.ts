import { describe, expect, it } from 'vitest';
import { GOALS, GOAL_SLIME, advance, dailyGoals, isGoalId, stampSlime, stampsToNext, STAMP_SLIME } from '../src/shop/goals';

describe('daily goals', () => {
  it('are three different goals, the same for everyone on a day', () => {
    for (let d = 1; d <= 60; d++) {
      const day = `2027-01-${String(((d - 1) % 28) + 1).padStart(2, '0')}`;
      const a = dailyGoals(day);
      expect(a).toHaveLength(3);
      expect(new Set(a.map((g) => g.id)).size).toBe(3);
      expect(dailyGoals(day).map((g) => g.id)).toEqual(a.map((g) => g.id));
    }
  });

  it('vary from day to day, and always include something easy', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 28; d++) {
      const goals = dailyGoals(`2027-02-${String(d).padStart(2, '0')}`);
      expect(goals[0].id).toBe('finish1');
      seen.add(goals.map((g) => g.id).join());
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('count a finished match, a win, pops, online and the challenge', () => {
    const cpuWin = { mode: 'cpu' as const, won: true, popped: 4 };
    expect(advance(GOALS.finish1, 0, cpuWin)).toBe(1);
    expect(advance(GOALS.finish2, 1, cpuWin)).toBe(2);
    expect(advance(GOALS.win1, 0, cpuWin)).toBe(1);
    expect(advance(GOALS.win1, 0, { ...cpuWin, won: false })).toBe(0);
    expect(advance(GOALS.pop3, 0, cpuWin)).toBe(3); // never past the target
    expect(advance(GOALS.pop6, 3, cpuWin)).toBe(6);
    expect(advance(GOALS.online1, 0, cpuWin)).toBe(0);
    expect(advance(GOALS.online1, 0, { ...cpuWin, mode: 'online' })).toBe(1);
    const run = { mode: 'challenge' as const, won: false, popped: 0 };
    expect(advance(GOALS.challenge1, 0, run)).toBe(1);
    expect(advance(GOALS.finish1, 0, run)).toBe(1); // a run is a finished game
    expect(advance(GOALS.win1, 0, { ...run, won: true })).toBe(0);
  });

  it('know their ids, and pay little', () => {
    expect(isGoalId('win1')).toBe(true);
    expect(isGoalId('toString')).toBe(false);
    expect(isGoalId(3)).toBe(false);
    expect(GOAL_SLIME * 3).toBeLessThanOrEqual(60);
  });
});

describe('moss stamps', () => {
  it('pay on every 7th stamp, once, and never reset', () => {
    expect(stampSlime(6, 0)).toEqual({ slime: 0, sevens: 0 });
    expect(stampSlime(7, 0)).toEqual({ slime: STAMP_SLIME, sevens: 1 });
    expect(stampSlime(7, 1)).toEqual({ slime: 0, sevens: 1 });
    expect(stampSlime(15, 1)).toEqual({ slime: STAMP_SLIME, sevens: 2 });
    expect(stampsToNext(0)).toBe(7);
    expect(stampsToNext(6)).toBe(1);
    expect(stampsToNext(7)).toBe(7);
  });
});
