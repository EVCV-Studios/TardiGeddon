// Player levels: one permanent level, 1 to 50, earned only by playing
// (docs/ENGAGEMENT.md §7). It never drops, expires or resets, and never
// unlocks a weapon or gives an edge. XP comes from finished matches and the
// daily challenge; each level pays Slime, and a few pay a one-off gift of
// coins. Plain constants and sums, so the menu can show the track without
// loading anything else; the server alone counts XP and pays.

export const MAX_LEVEL = 50;

/** XP from one finished match: online (counted by the server) or against the CPU (reported by the game). */
export interface MatchXp {
  mode: 'online' | 'cpu';
  won: boolean;
  popped: number;
}

/** XP for finishing, winning and each tardigrade popped (up to POP_MAX). */
export const XP_RATES = {
  online: { played: 100, won: 50, pop: 10 },
  cpu: { played: 50, won: 25, pop: 5 },
} as const;
export const POP_MAX = 8;

/** Most XP the CPU can pay in one (UTC) day: the game reports those matches itself. */
export const CPU_XP_PER_DAY = 600;
/** The daily challenge's XP, once a day. */
export const CHALLENGE_XP = 50;
/** What a level pays: Slime for every level... */
export const LEVEL_SLIME = 50;
/** ...and coins at these levels, once each, only to an account with a confirmed email. */
export const LEVEL_COINS: Readonly<Record<number, number>> = { 10: 25, 20: 50, 30: 75, 40: 100, 50: 150 };

export function xpFor(r: MatchXp): number {
  const rate = XP_RATES[r.mode];
  return rate.played + (r.won ? rate.won : 0) + Math.min(Math.max(0, Math.floor(r.popped)), POP_MAX) * rate.pop;
}

/** XP needed to get from `level` to the next: 200 at first, 50 more each level, up to 1,000. */
export function xpToNext(level: number): number {
  return level >= MAX_LEVEL ? 0 : Math.min(1000, 200 + 50 * (level - 1));
}

/** XP at which `level` is reached (level 1: 0). */
export function xpAt(level: number): number {
  let total = 0;
  for (let l = 1; l < Math.min(level, MAX_LEVEL); l++) total += xpToNext(l);
  return total;
}

export interface LevelInfo {
  xp: number;
  level: number;
  /** XP into this level and what it takes to finish it (0 at the top). */
  into: number;
  need: number;
}

export function levelFor(xp: number): LevelInfo {
  const x = Math.max(0, Math.floor(xp));
  let level = 1;
  let left = x;
  while (level < MAX_LEVEL && left >= xpToNext(level)) left -= xpToNext(level++);
  return { xp: x, level, into: level >= MAX_LEVEL ? 0 : left, need: xpToNext(level) };
}

/** What reaching one level pays. */
export function levelReward(level: number): { slime: number; coins: number } {
  return level >= 2 && level <= MAX_LEVEL ? { slime: LEVEL_SLIME, coins: LEVEL_COINS[level] ?? 0 } : { slime: 0, coins: 0 };
}

/** What the levels after `from` up to and including `to` pay in all. */
export function rewardsBetween(from: number, to: number): { slime: number; coins: number } {
  let slime = 0;
  let coins = 0;
  for (let l = Math.max(2, from + 1); l <= Math.min(to, MAX_LEVEL); l++) {
    const r = levelReward(l);
    slime += r.slime;
    coins += r.coins;
  }
  return { slime, coins };
}

/** The next level that pays coins after `level`, if any: "something to look forward to". */
export function nextCoinLevel(level: number): number | null {
  return Object.keys(LEVEL_COINS).map(Number).sort((a, b) => a - b).find((l) => l > level) ?? null;
}

/** Most CPU XP an account's earlier matches count for when levels start (the CPU's daily cap, for ten days). */
export const CATCH_UP_CPU_MAX = CPU_XP_PER_DAY * 10;

/**
 * XP for the matches an account had already played when levels began: online
 * matches in full, against the CPU up to CATCH_UP_CPU_MAX, and pops at the lower rate.
 */
export function catchUpXp(s: { onlinePlayed: number; onlineWon: number; cpuPlayed: number; cpuWon: number; popped: number }): number {
  const online = s.onlinePlayed * XP_RATES.online.played + s.onlineWon * XP_RATES.online.won;
  const cpu = Math.min(CATCH_UP_CPU_MAX, s.cpuPlayed * XP_RATES.cpu.played + s.cpuWon * XP_RATES.cpu.won);
  return online + cpu + s.popped * XP_RATES.cpu.pop;
}
