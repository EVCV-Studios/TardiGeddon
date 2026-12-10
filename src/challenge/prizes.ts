// Weekly challenge prizes: the rules (docs/SHOP_REWORK.md §4b). Plain numbers
// and pure functions, so the server (server/challengePrizes.ts), the menu
// (ui/challengePrizes.ts) and the tests all use the same sums. The server
// alone settles and pays; the menu only shows.
//
// - A week is Monday to Sunday, UTC. Per challenge, each player's best single
//   score of the week counts. 1st 100 coins, 2nd 60, 3rd 40, 4th to 10th 20.
//   Equal scores go to whoever set it first.
// - Gold week: a gold run on 5 of the week's 7 days pays 20, once a week per challenge.
// - Most one player can get from challenges in a week: 140 coins.
// - Only players who can be told apart from a throwaway account win coins:
//   a confirmed email, an account a week old, ten matches played. The others
//   are on the boards but skipped: the place goes to the next player down.
// - Every score was played back by the server (server/challenges.ts); the one
//   check left is for scores nobody could set by hand, which wait for the
//   owner's look on the Sales page instead of paying.
//
// Kept free of the sim (only constants), so the menu can import it.

import { TICK_RATE } from '../sim/types';
import { CHALLENGE_KINDS, TARGET_COUNT, type ChallengeKind } from './meta';

/** Coins for each place of a week's podium, best first (4th to 10th pay the same). */
export const PODIUM_COINS: readonly number[] = [100, 60, 40, 20, 20, 20, 20, 20, 20, 20];
/** Places that win coins. */
export const PODIUM_SIZE = PODIUM_COINS.length;
/** A gold run on this many days of a week... */
export const GOLD_DAYS_NEEDED = 5;
/** ...pays this, once a week per challenge. */
export const GOLD_WEEK_COINS = 20;
/** Most coins one player can win from challenges in one week (the podium and gold week of both can't stack past it). */
export const WEEK_COINS_MAX = 140;

/** Winning coins needs an account this old, in days... */
export const PRIZE_MIN_ACCOUNT_DAYS = 7;
/** ...this many matches played (online or against the CPU, as for invites)... */
export const PRIZE_MIN_MATCHES = 10;
/* ...and a confirmed email. */

/**
 * Gold: fixed scores, the same every day. Target Smash: 6 or more of the 8
 * targets. Rope Race: the finish line in 40 seconds or less (the Expert CPU
 * takes 11 to 32 s, 22 on a typical course, and the Normal CPU 45, so a regular
 * player manages it on most days).
 * Chosen so a regular player gets gold on most days and a new one on some.
 */
export const GOLD_TARGETS = 6;
export const GOLD_ROPE_SECONDS = 40;
export const GOLD_ROPE_TICKS = GOLD_ROPE_SECONDS * TICK_RATE;

/**
 * "Nobody can do that by hand": the server's replay is the real check, so this
 * only catches scores far past what the game's own Expert CPU can do (it needs
 * 6.7 s a target at best, and a flawless, pause-free run takes 4.6 s round the
 * shortest Rope Race course, to the finish line). Those
 * are held for the owner's look instead of paying.
 */
export const TARGET_MIN_TICKS_EACH = 3 * TICK_RATE;
export const ROPE_MIN_TICKS = 4 * TICK_RATE;

export function isGold(kind: ChallengeKind, value: number): boolean {
  return kind === 'rope' ? value >= 0 && value <= GOLD_ROPE_TICKS : value >= GOLD_TARGETS;
}

/** Is this score so good it needs the owner's look before it pays? */
export function suspicious(kind: ChallengeKind, value: number, ticks: number): boolean {
  if (kind === 'rope') return value >= 0 && value < ROPE_MIN_TICKS;
  return value > TARGET_COUNT || (value > 0 && ticks < value * TARGET_MIN_TICKS_EACH);
}

// ---------------------------------------------------------------- weeks

const DAY_MS = 86_400_000;

/** A "YYYY-MM-DD" day as days since 1970 (UTC), or NaN if it isn't a real date. */
function dayNumber(day: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
  const ms = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === day ? ms / DAY_MS : NaN;
}

export function addDays(day: string, n: number): string {
  return new Date((dayNumber(day) + n) * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday of the week a day is in. */
export function weekOf(day: string): string {
  const monday = (new Date(dayNumber(day) * DAY_MS).getUTCDay() + 6) % 7; // 0 = Monday
  return addDays(day, -monday);
}

/** A real Monday, written YYYY-MM-DD: what names a week. */
export function isWeek(v: unknown): v is string {
  return typeof v === 'string' && Number.isFinite(dayNumber(v)) && weekOf(v) === v;
}

/** The week's seven days, Monday first. */
export function weekDays(week: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(week, i));
}

/** The week a moment is in. */
export function thisWeek(now: Date): string {
  return weekOf(now.toISOString().slice(0, 10));
}

/** When the week ends (the next Monday, 00:00 UTC). */
export function weekEnd(week: string): Date {
  return new Date(dayNumber(addDays(week, 7)) * DAY_MS);
}

/**
 * The latest week that can't change any more. The server still takes a run
 * for yesterday (server/challenges.ts acceptableDay: a run that finished just
 * after midnight), so a week stays open for runs until the end of the Monday
 * after it, and is settled from the Tuesday on.
 */
export function lastClosedWeek(now: Date): string {
  return weekOf(addDays(now.toISOString().slice(0, 10), -8));
}

// ------------------------------------------------------------ eligibility

/** What the rules need to know about a player (read by the server from the account and its stats). */
export interface PlayerFacts {
  emailVerified: boolean;
  /** When the account was made (ms since 1970). */
  createdAt: number;
  /** Matches played, online and against the CPU. */
  matches: number;
}

export type Missing = 'email' | 'age' | 'matches';

export interface Eligibility {
  ok: boolean;
  /** What is still missing, in the order to say it. */
  missing: Missing[];
  /** Days until the account is old enough, and matches still to play (0 if fine). */
  daysLeft: number;
  matchesLeft: number;
}

export function eligibility(f: PlayerFacts | undefined, now: number): Eligibility {
  if (!f) return { ok: false, missing: ['email', 'age', 'matches'], daysLeft: PRIZE_MIN_ACCOUNT_DAYS, matchesLeft: PRIZE_MIN_MATCHES };
  const daysLeft = Math.max(0, Math.ceil((f.createdAt + PRIZE_MIN_ACCOUNT_DAYS * DAY_MS - now) / DAY_MS));
  const matchesLeft = Math.max(0, PRIZE_MIN_MATCHES - Math.floor(f.matches));
  const missing: Missing[] = [];
  if (!f.emailVerified) missing.push('email');
  if (daysLeft > 0) missing.push('age');
  if (matchesLeft > 0) missing.push('matches');
  return { ok: !missing.length, missing, daysLeft, matchesLeft };
}

// ---------------------------------------------------------------- ranking

/** A player's best run of the week in one challenge. */
export interface WeekScore {
  userId: string;
  kind: ChallengeKind;
  value: number;
  ticks: number;
  /** For sorting: higher is better (challengeScore in daily.ts). */
  score: number;
  /** When it was set (ms since 1970): equal scores go to the earlier one. */
  at: number;
}

/** Best first: higher score, then the one set first (then the account id, only so the order is always the same). */
export function rankScores(rows: readonly WeekScore[]): WeekScore[] {
  return [...rows].sort((a, b) => b.score - a.score || a.at - b.at || (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0));
}

export interface Placing extends WeekScore {
  /** Place on the board, with everyone counted (1 is the best). */
  rank: number;
  /** Place for prizes, counting only players who can win coins: null if this player can't, or is below 10th. */
  place: number | null;
  /** Coins for the place (0 for none). */
  coins: number;
}

/**
 * The whole board for one challenge, with who wins what. A player who can't
 * win coins stays on the board but is skipped: the places go to the next
 * players down, so there are always ten winners if ten can win.
 */
export function placings(rows: readonly WeekScore[], facts: ReadonlyMap<string, PlayerFacts>, now: number): Placing[] {
  let next = 1;
  return rankScores(rows).map((r, i) => {
    const place = next <= PODIUM_SIZE && eligibility(facts.get(r.userId), now).ok ? next++ : null;
    return { ...r, rank: i + 1, place, coins: place ? PODIUM_COINS[place - 1] : 0 };
  });
}

// ---------------------------------------------------------------- the week

/** A player's number of gold days in one challenge. */
export interface GoldDays {
  userId: string;
  kind: ChallengeKind;
  days: number;
}

/** Gold days from a player's best run on each day they played: how many days were gold. */
export function countGold(kind: ChallengeKind, runs: readonly { day: string; value: number }[]): number {
  return new Set(runs.filter((r) => isGold(kind, r.value)).map((r) => r.day)).size;
}

export type PayoutReason = 'place' | 'gold';

export interface Payout {
  kind: ChallengeKind;
  userId: string;
  reason: PayoutReason;
  /** The podium place (1 to 10) for `place`; null for `gold`. */
  place: number | null;
  /** After the weekly cap. */
  coins: number;
  /** The score behind a podium place (null for gold). */
  value: number | null;
  ticks: number | null;
  score: number | null;
  /** Why this waits for the owner's look instead of paying; null when it pays. */
  held: string | null;
}

/**
 * What a closed week pays, for both challenges at once (the cap is per player
 * across them). Podium places come first, then gold weeks, so a cap cuts the
 * smaller gold prizes first. Held payouts count towards the cap as well, so
 * paying one later can't take a player past it.
 */
export function planWeek(input: { scores: readonly WeekScore[]; gold: readonly GoldDays[]; facts: ReadonlyMap<string, PlayerFacts>; now: number }): Payout[] {
  const wanted: Payout[] = [];
  for (const kind of CHALLENGE_KINDS) {
    for (const p of placings(input.scores.filter((s) => s.kind === kind), input.facts, input.now)) {
      if (!p.place) continue;
      wanted.push({ kind, userId: p.userId, reason: 'place', place: p.place, coins: p.coins, value: p.value, ticks: p.ticks, score: p.score, held: suspicious(kind, p.value, p.ticks) ? 'score too good to be played by hand' : null });
    }
  }
  for (const kind of CHALLENGE_KINDS) {
    const gold = input.gold
      .filter((g) => g.kind === kind && g.days >= GOLD_DAYS_NEEDED && eligibility(input.facts.get(g.userId), input.now).ok)
      .sort((a, b) => (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0));
    for (const g of gold) wanted.push({ kind, userId: g.userId, reason: 'gold', place: null, coins: GOLD_WEEK_COINS, value: null, ticks: null, score: null, held: null });
  }
  const used = new Map<string, number>();
  const out: Payout[] = [];
  for (const p of wanted) {
    const left = WEEK_COINS_MAX - (used.get(p.userId) ?? 0);
    const coins = Math.min(p.coins, left);
    if (coins <= 0) continue;
    used.set(p.userId, (used.get(p.userId) ?? 0) + coins);
    out.push({ ...p, coins });
  }
  return out;
}

// ------------------------------------------------- what the server tells the game

/** One challenge, as the Free stuff page shows it. */
export interface KindStatus {
  kind: ChallengeKind;
  /** This player's best run this week (null: none yet). */
  best: { value: number; ticks: number } | null;
  /** Their place on the board (everyone counted), if they have a run. */
  place: number | null;
  /** Coins they'd win if the week ended now (0: none, or they can't win coins yet). */
  prize: number;
  /** Days of this week with a gold run so far (of GOLD_DAYS_NEEDED). */
  gold: number;
}

/** What a settled week paid this player (a prize held for a look shows as `held`). */
export interface WeekResult {
  week: string;
  wins: { kind: ChallengeKind; reason: PayoutReason; place: number | null; coins: number; held: boolean }[];
}

/** GET /api/me's challengePrizes: this week so far, and last week's result. */
export interface ChallengePrizeStatus {
  /** The week under way (its Monday) and when it ends (ISO time). */
  week: string;
  ends: string;
  eligible: Eligibility;
  kinds: KindStatus[];
  last?: WeekResult;
}

/** Prizes paid since the player last looked (told once), for the pop-up. */
export interface ChallengeNews {
  coins: number;
  wins: { kind: ChallengeKind; reason: PayoutReason; place: number | null; coins: number }[];
}

/** A prize held for the owner's look (the Sales page). */
export interface HeldPrize {
  id: number;
  week: string;
  kind: ChallengeKind;
  place: number | null;
  coins: number;
  value: number | null;
  ticks: number | null;
  why: string;
  name: string;
  email: string;
  at: string;
}
