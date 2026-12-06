import { describe, expect, it } from 'vitest';
import { CATCH_UP_CPU_MAX, CHALLENGE_XP, CPU_XP_PER_DAY, LEVEL_COINS, LEVEL_SLIME, MAX_LEVEL, catchUpXp, levelFor, levelReward, nextCoinLevel, rewardsBetween, xpAt, xpFor, xpToNext } from '../src/shop/levels';

describe('levels', () => {
  it('follow the plan: 200 XP at first, 50 more each level up to 1,000, 42,200 XP in all', () => {
    expect(xpToNext(1)).toBe(200);
    expect(xpToNext(2)).toBe(250);
    expect(xpToNext(17)).toBe(1000);
    expect(xpToNext(40)).toBe(1000);
    expect(xpToNext(MAX_LEVEL)).toBe(0);
    expect(xpAt(MAX_LEVEL)).toBe(42_200);
  });

  it('are worked out from XP, and never go past the top', () => {
    expect(levelFor(0)).toEqual({ xp: 0, level: 1, into: 0, need: 200 });
    expect(levelFor(199)).toMatchObject({ level: 1, into: 199 });
    expect(levelFor(200)).toEqual({ xp: 200, level: 2, into: 0, need: 250 });
    expect(levelFor(450)).toMatchObject({ level: 3, into: 0 });
    expect(levelFor(42_199)).toMatchObject({ level: 49 });
    expect(levelFor(42_200)).toEqual({ xp: 42_200, level: 50, into: 0, need: 0 });
    expect(levelFor(1e9).level).toBe(50);
    expect(levelFor(-5).level).toBe(1);
    for (let l = 1; l <= MAX_LEVEL; l++) expect(levelFor(xpAt(l)).level).toBe(l);
  });

  it('pay Slime for every level but the first, and coins at 10, 20, 30, 40 and 50 (400 in all)', () => {
    expect(levelReward(1)).toEqual({ slime: 0, coins: 0 });
    expect(levelReward(2)).toEqual({ slime: LEVEL_SLIME, coins: 0 });
    expect(levelReward(10)).toEqual({ slime: 50, coins: 25 });
    expect(rewardsBetween(1, MAX_LEVEL)).toEqual({ slime: 2450, coins: 400 });
    expect(Object.values(LEVEL_COINS).reduce((a, b) => a + b, 0)).toBe(400);
    expect(rewardsBetween(9, 10)).toEqual({ slime: 50, coins: 25 });
    expect(rewardsBetween(10, 10)).toEqual({ slime: 0, coins: 0 });
    expect(rewardsBetween(5, 3)).toEqual({ slime: 0, coins: 0 });
    expect(nextCoinLevel(1)).toBe(10);
    expect(nextCoinLevel(10)).toBe(20);
    expect(nextCoinLevel(50)).toBeNull();
  });

  it('give XP for finishing, winning and each pop (up to eight), more online than against the CPU', () => {
    expect(xpFor({ mode: 'online', won: false, popped: 0 })).toBe(100);
    expect(xpFor({ mode: 'online', won: true, popped: 3 })).toBe(180);
    expect(xpFor({ mode: 'cpu', won: true, popped: 100 })).toBe(50 + 25 + 8 * 5);
    expect(CPU_XP_PER_DAY).toBe(600);
    expect(CHALLENGE_XP).toBe(50);
  });

  it('start existing players from the matches they have played, with the CPU part capped', () => {
    expect(catchUpXp({ onlinePlayed: 10, onlineWon: 4, cpuPlayed: 0, cpuWon: 0, popped: 20 })).toBe(1000 + 200 + 100);
    expect(catchUpXp({ onlinePlayed: 0, onlineWon: 0, cpuPlayed: 100000, cpuWon: 50000, popped: 0 })).toBe(CATCH_UP_CPU_MAX);
  });
});
