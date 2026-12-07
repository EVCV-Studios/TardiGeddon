// Today's goals and Moss stamps (the plan is docs/ENGAGEMENT.md §10). Pure: the
// server counts and pays (server/goals.ts), the game shows (ui/today.ts), and a
// signed-out player's card counts on the device with the same rules and pays nothing.
//
// - Three small goals a day, the same for everyone, picked from the date.
// - Unfinished goals carry over until there are six open.
// - A goal pays its Slime the moment it is done. No claim buttons.
// - One Moss stamp for each day a match is finished; every 7th stamp pays more.
//   Stamps never reset and nothing is lost by staying away.

import { tk } from '../i18n/tk';

export type GoalKind = 'finish' | 'win' | 'pop' | 'online' | 'challenge';

export interface GoalDef {
  id: string;
  kind: GoalKind;
  target: number;
  /** English: shown with t(text). */
  text: string;
}

/** What a finished match (or daily challenge run) says, for counting goals. */
export interface GoalFacts {
  mode: 'cpu' | 'online' | 'challenge';
  won: boolean;
  popped: number;
}

export const GOAL_SLIME = 20;
/** Every this-many stamps pays STAMP_SLIME. */
export const STAMP_EVERY = 7;
export const STAMP_SLIME = 150;
/** Most goals open at once: today's three and up to three carried over. */
export const MAX_OPEN = 6;
export const GOALS_PER_DAY = 3;

export const GOALS: Record<string, GoalDef> = Object.fromEntries(
  (
    [
      { id: 'finish1', kind: 'finish', target: 1, text: tk('Finish a match') },
      { id: 'finish2', kind: 'finish', target: 2, text: tk('Finish 2 matches') },
      { id: 'win1', kind: 'win', target: 1, text: tk('Win a match') },
      { id: 'pop3', kind: 'pop', target: 3, text: tk('Pop 3 tardigrades') },
      { id: 'pop6', kind: 'pop', target: 6, text: tk('Pop 6 tardigrades') },
      { id: 'online1', kind: 'online', target: 1, text: tk('Play an online match') },
      { id: 'challenge1', kind: 'challenge', target: 1, text: tk('Play today’s daily challenge') },
    ] as GoalDef[]
  ).map((g) => [g.id, g]),
);

export const isGoalId = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(GOALS, id);

// One easy, one to play something different, one for skill: so a day is never three of the same.
const EASY = ['finish1'];
const PLAY = ['online1', 'challenge1', 'finish2'];
const SKILL = ['win1', 'pop3', 'pop6'];

/** A small, steady number from a date: the same on every device (no random). */
function dayNumber(day: string): number {
  let h = 2166136261;
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** The three goals for a day ("2026-12-07"), the same for everyone. */
export function dailyGoals(day: string): GoalDef[] {
  const n = dayNumber(day);
  return [EASY[n % EASY.length], PLAY[(n >>> 3) % PLAY.length], SKILL[(n >>> 7) % SKILL.length]].map((id) => GOALS[id]);
}

/** How far the match moves a goal (never past its target). */
export function advance(goal: GoalDef, progress: number, f: GoalFacts): number {
  let add = 0;
  switch (goal.kind) {
    case 'finish':
      add = 1; // a finished match or challenge run
      break;
    case 'win':
      add = f.won && f.mode !== 'challenge' ? 1 : 0;
      break;
    case 'pop':
      add = f.mode === 'challenge' ? 0 : Math.max(0, Math.min(40, Math.floor(f.popped)));
      break;
    case 'online':
      add = f.mode === 'online' ? 1 : 0;
      break;
    case 'challenge':
      add = f.mode === 'challenge' ? 1 : 0;
      break;
  }
  return Math.min(goal.target, progress + add);
}

/** Slime owed for stamps: every STAMP_EVERY-th stamp, for those not paid yet. */
export function stampSlime(stamps: number, paidSevens: number): { slime: number; sevens: number } {
  const sevens = Math.floor(stamps / STAMP_EVERY);
  return { slime: Math.max(0, sevens - paidSevens) * STAMP_SLIME, sevens: Math.max(sevens, paidSevens) };
}

/** Stamps still to go to the next paying one (1 to STAMP_EVERY). */
export function stampsToNext(stamps: number): number {
  return STAMP_EVERY - (stamps % STAMP_EVERY);
}

/** One goal as the card shows it. */
export interface GoalShown {
  id: string;
  progress: number;
  target: number;
  done: boolean;
  /** From an earlier day. */
  carried?: boolean;
}

/** What /api/me says about Today (and what the card shows on a device that isn't signed in). */
export interface TodayShown {
  day: string;
  goals: GoalShown[];
  stamps: number;
}
