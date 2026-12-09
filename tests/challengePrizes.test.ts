import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import {
  GOLD_DAYS_NEEDED,
  GOLD_ROPE_TICKS,
  GOLD_TARGETS,
  GOLD_WEEK_COINS,
  PODIUM_COINS,
  PODIUM_SIZE,
  PRIZE_MIN_ACCOUNT_DAYS,
  PRIZE_MIN_MATCHES,
  ROPE_MIN_TICKS,
  TARGET_MIN_TICKS_EACH,
  WEEK_COINS_MAX,
  addDays,
  countGold,
  eligibility,
  isGold,
  isWeek,
  lastClosedWeek,
  placings,
  planWeek,
  rankScores,
  suspicious,
  thisWeek,
  weekDays,
  weekEnd,
  weekOf,
  type GoldDays,
  type PlayerFacts,
  type WeekScore,
} from '../src/challenge/prizes';
import { TARGET_COUNT, type ChallengeKind } from '../src/challenge/meta';
import { acceptableDay, migrateChallenges } from '../server/challenges';
import { Standings, challengeNews, challengeStatus, decideHeld, heldPrizes, migrateChallengePrizes, settleDue, settleWeek, weekBoard } from '../server/challengePrizes';
import { migrate } from '../server/store';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-20T12:00:00Z');
const OLD = NOW - 30 * DAY;

/** The ranking sum the board uses (src/challenge/daily.ts challengeScore), written out so these tests don't load the sim. */
const MAX_FRAMES = 50 * 60 * 15;
const targetsScore = (value: number, ticks: number) => value * (MAX_FRAMES + 1) + (MAX_FRAMES - Math.min(MAX_FRAMES, ticks));
const ropeScore = (value: number) => (value < 0 ? -1 : MAX_FRAMES - value);

let n = 0;
/** A player's best run of a week (Target Smash unless said). */
function score(userId: string, value: number, ticks: number, at = 1000 + n++, kind: ChallengeKind = 'targets'): WeekScore {
  return { userId, kind, value, ticks, score: kind === 'rope' ? ropeScore(value) : targetsScore(value, ticks), at };
}
const good: PlayerFacts = { emailVerified: true, createdAt: OLD, matches: 40 };
const facts = (...ids: string[]) => new Map(ids.map((id) => [id, good]));

describe('weeks', () => {
  it('run Monday to Sunday (UTC), named by their Monday', () => {
    expect(weekOf('2026-12-09')).toBe('2026-12-07'); // a Wednesday
    expect(weekOf('2026-12-07')).toBe('2026-12-07');
    expect(weekOf('2026-12-13')).toBe('2026-12-07'); // the Sunday
    expect(weekOf('2026-12-14')).toBe('2026-12-14');
    expect(weekOf('2027-01-01')).toBe('2026-12-28'); // across the new year
    expect(weekDays('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(thisWeek(new Date('2026-12-13T23:59:59Z'))).toBe('2026-12-07');
    expect(thisWeek(new Date('2026-12-14T00:00:00Z'))).toBe('2026-12-14');
    expect(weekEnd('2026-12-07').toISOString()).toBe('2026-12-14T00:00:00.000Z');
  });

  it('are only real Mondays', () => {
    expect(isWeek('2026-12-07')).toBe(true);
    expect(isWeek('2026-12-08')).toBe(false);
    expect(isWeek('2026-02-30')).toBe(false);
    expect(isWeek('nope')).toBe(false);
    expect(isWeek(20261207)).toBe(false);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('can be settled once no run for them can come in: from the Tuesday after, like acceptableDay says', () => {
    // Sunday 13 Dec is yesterday on Monday 14 Dec, so a run for it is still taken then...
    expect(acceptableDay('2026-12-13', new Date('2026-12-14T23:59:59Z'))).toBe(true);
    expect(lastClosedWeek(new Date('2026-12-14T23:59:59Z'))).toBe('2026-11-30');
    // ...and not from Tuesday 00:00, which is when the week 7 Dec closes.
    expect(acceptableDay('2026-12-13', new Date('2026-12-15T00:00:00Z'))).toBe(false);
    expect(lastClosedWeek(new Date('2026-12-15T00:00:00Z'))).toBe('2026-12-07');
    expect(lastClosedWeek(new Date('2026-12-21T12:00:00Z'))).toBe('2026-12-07');
    expect(lastClosedWeek(new Date('2026-12-21T23:59:59Z'))).toBe('2026-12-07'); // Monday: the week of 14 Dec isn't closed to runs yet
    expect(lastClosedWeek(new Date('2026-12-22T00:00:00Z'))).toBe('2026-12-14');
    expect(lastClosedWeek(new Date('2026-12-28T23:59:59Z'))).toBe('2026-12-14');
    expect(lastClosedWeek(new Date('2026-12-29T00:00:00Z'))).toBe('2026-12-21');
  });
});

describe('who can win coins', () => {
  it('needs a confirmed email, an account a week old and ten matches', () => {
    expect(eligibility(good, NOW)).toEqual({ ok: true, missing: [], daysLeft: 0, matchesLeft: 0 });
    expect(eligibility({ ...good, emailVerified: false }, NOW).missing).toEqual(['email']);
    expect(eligibility({ ...good, matches: PRIZE_MIN_MATCHES - 1 }, NOW)).toMatchObject({ ok: false, missing: ['matches'], matchesLeft: 1 });
    expect(eligibility({ ...good, matches: PRIZE_MIN_MATCHES }, NOW).ok).toBe(true);
    // Exactly a week old counts; a second short doesn't.
    expect(eligibility({ ...good, createdAt: NOW - PRIZE_MIN_ACCOUNT_DAYS * DAY }, NOW).ok).toBe(true);
    expect(eligibility({ ...good, createdAt: NOW - PRIZE_MIN_ACCOUNT_DAYS * DAY + 1000 }, NOW)).toMatchObject({ ok: false, missing: ['age'], daysLeft: 1 });
    expect(eligibility({ ...good, createdAt: NOW - 2 * DAY }, NOW).daysLeft).toBe(5);
    // Everything missing, in the order to say it.
    expect(eligibility({ emailVerified: false, createdAt: NOW, matches: 0 }, NOW).missing).toEqual(['email', 'age', 'matches']);
    // An account that isn't there can't win.
    expect(eligibility(undefined, NOW).ok).toBe(false);
  });
});

describe('the weekly podium', () => {
  it('pays 100, 60, 40 and then 20 down to 10th', () => {
    expect(PODIUM_COINS).toEqual([100, 60, 40, 20, 20, 20, 20, 20, 20, 20]);
    expect(PODIUM_SIZE).toBe(10);
    const rows = Array.from({ length: 12 }, (_, i) => score(`p${i}`, 8 - Math.floor(i / 2), 3000 + i));
    const ids = rows.map((r) => r.userId);
    const p = placings(rows, facts(...ids), NOW);
    expect(p.map((x) => x.coins)).toEqual([...PODIUM_COINS, 0, 0]);
    expect(p.map((x) => x.place)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, null, null]);
    expect(p.map((x) => x.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('ranks by score, and gives equal scores to whoever set it first', () => {
    const rows = [score('late', 7, 3000, 5000), score('best', 8, 4000, 9000), score('early', 7, 3000, 1000), score('slow', 7, 3500, 100)];
    expect(rankScores(rows).map((r) => r.userId)).toEqual(['best', 'early', 'late', 'slow']);
    // A better time beats a more targets-popped-later tie: fewer seconds is the tie-break within the score itself.
    expect(rankScores([score('a', 5, 2000, 10), score('b', 5, 1000, 20)])[0].userId).toBe('b');
    // The same score at the very same moment: the order is still always the same.
    expect(rankScores([score('z', 6, 100, 7), score('a', 6, 100, 7)]).map((r) => r.userId)).toEqual(['a', 'z']);
    // Doesn't change what it was given.
    expect(rows[0].userId).toBe('late');
  });

  it('is by the Rope Race time, lower being better', () => {
    const rows = [score('slow', 900, 0, 1, 'rope'), score('fast', 500, 0, 2, 'rope'), score('none', -1, 0, 3, 'rope')];
    const ranked = rankScores(rows);
    expect(ranked.map((r) => r.userId)).toEqual(['fast', 'slow', 'none']);
  });

  it('skips players who can’t win coins, so the places go to the next ones down', () => {
    const rows = [score('new', 8, 3000, 1), score('nomail', 8, 3100, 2), score('a', 7, 3000, 3), score('b', 6, 3000, 4)];
    const f = facts('a', 'b');
    f.set('new', { ...good, createdAt: NOW - DAY });
    f.set('nomail', { ...good, emailVerified: false });
    const p = placings(rows, f, NOW);
    // They stay on the board in their own places, with no prize...
    expect(p.map((x) => [x.userId, x.rank, x.place, x.coins])).toEqual([
      ['new', 1, null, 0],
      ['nomail', 2, null, 0],
      ['a', 3, 1, 100],
      ['b', 4, 2, 60],
    ]);
  });

  it('gives ten winners when ten can win, however many can’t', () => {
    const cheats = Array.from({ length: 30 }, (_, i) => score(`x${i}`, 8, 3000 + i, i));
    const real = Array.from({ length: 12 }, (_, i) => score(`r${i}`, 7, 3000 + i, 100 + i));
    const f = facts(...real.map((r) => r.userId));
    const p = placings([...cheats, ...real], f, NOW).filter((x) => x.place);
    expect(p).toHaveLength(10);
    expect(p[0]).toMatchObject({ userId: 'r0', rank: 31, place: 1, coins: 100 });
  });

  it('pays nobody when nobody played, or nobody can win', () => {
    expect(placings([], new Map(), NOW)).toEqual([]);
    expect(planWeek({ scores: [], gold: [], facts: new Map(), now: NOW })).toEqual([]);
    expect(planWeek({ scores: [score('x', 8, 3000)], gold: [], facts: new Map(), now: NOW })).toEqual([]);
  });
});

describe('gold', () => {
  it('is a fixed score: 6 of 8 targets, or the flag in 40 seconds', () => {
    expect(GOLD_TARGETS).toBe(6);
    expect(isGold('targets', 6)).toBe(true);
    expect(isGold('targets', 5)).toBe(false);
    expect(isGold('targets', TARGET_COUNT)).toBe(true);
    expect(GOLD_ROPE_TICKS).toBe(2000);
    expect(isGold('rope', 2000)).toBe(true);
    expect(isGold('rope', 2001)).toBe(false);
    expect(isGold('rope', -1)).toBe(false); // never finished
    expect(isGold('rope', 0)).toBe(true);
  });

  it('counts days, each once, however many runs', () => {
    const runs = [
      { day: '2026-12-07', value: 7 },
      { day: '2026-12-07', value: 8 },
      { day: '2026-12-08', value: 5 },
      { day: '2026-12-09', value: 6 },
    ];
    expect(countGold('targets', runs)).toBe(2);
    expect(countGold('rope', [{ day: '2026-12-07', value: -1 }, { day: '2026-12-08', value: 1500 }])).toBe(1);
  });

  it('pays 20 for gold on five days of the week, only to a player who can win coins', () => {
    const gold: GoldDays[] = [
      { userId: 'five', kind: 'targets', days: GOLD_DAYS_NEEDED },
      { userId: 'seven', kind: 'rope', days: 7 },
      { userId: 'four', kind: 'targets', days: GOLD_DAYS_NEEDED - 1 },
      { userId: 'nomail', kind: 'targets', days: 7 },
    ];
    const f = facts('five', 'seven', 'four');
    f.set('nomail', { ...good, emailVerified: false });
    const plan = planWeek({ scores: [], gold, facts: f, now: NOW });
    expect(plan.map((p) => [p.userId, p.kind, p.reason, p.coins, p.place, p.held])).toEqual([
      ['five', 'targets', 'gold', GOLD_WEEK_COINS, null, null],
      ['seven', 'rope', 'gold', GOLD_WEEK_COINS, null, null],
    ]);
  });
});

describe('the weekly cap', () => {
  it('is 140 coins a player across both challenges, podium before gold', () => {
    expect(WEEK_COINS_MAX).toBe(140);
    // First in both challenges and gold in both: 100 + 100 + 20 + 20 → 140, the second win cut short and no gold left.
    const scores = [score('star', 8, 3000, 1, 'targets'), score('star', 400, 0, 2, 'rope'), score('other', 7, 3000, 3, 'targets')];
    const gold: GoldDays[] = [{ userId: 'star', kind: 'targets', days: 7 }, { userId: 'star', kind: 'rope', days: 7 }];
    const plan = planWeek({ scores, gold, facts: facts('star', 'other'), now: NOW });
    const mine = plan.filter((p) => p.userId === 'star');
    expect(mine.map((p) => [p.kind, p.reason, p.coins])).toEqual([['targets', 'place', 100], ['rope', 'place', 40]]);
    expect(mine.reduce((s, p) => s + p.coins, 0)).toBe(WEEK_COINS_MAX);
    // Others aren't touched by it.
    expect(plan.filter((p) => p.userId === 'other').map((p) => p.coins)).toEqual([60]);
  });

  it('lets a first place and both gold weeks through whole: 100 + 20 + 20', () => {
    const scores = [score('star', 8, 3000, 1, 'targets')];
    const gold: GoldDays[] = [{ userId: 'star', kind: 'targets', days: 6 }, { userId: 'star', kind: 'rope', days: 5 }];
    const plan = planWeek({ scores, gold, facts: facts('star'), now: NOW });
    expect(plan.map((p) => p.coins)).toEqual([100, 20, 20]);
  });

  it('counts a place held for a look, so paying it later can’t go past the cap', () => {
    const scores = [score('bot', TARGET_COUNT, 100, 1, 'targets'), score('bot', 500, 0, 2, 'rope')];
    const plan = planWeek({ scores, gold: [{ userId: 'bot', kind: 'rope', days: 7 }], facts: facts('bot'), now: NOW });
    expect(plan.map((p) => [p.kind, p.reason, p.coins, p.held !== null])).toEqual([['targets', 'place', 100, true], ['rope', 'place', 40, false]]);
  });

  it('never pays one player twice for one placing', () => {
    // Two runs by one account can't be two places: only one best a week is passed in per player and challenge.
    const rows = [score('a', 8, 3000, 1), score('b', 7, 3000, 2)];
    const plan = planWeek({ scores: rows, gold: [], facts: facts('a', 'b'), now: NOW });
    expect(new Set(plan.map((p) => `${p.kind}:${p.userId}:${p.reason}`)).size).toBe(plan.length);
  });
});

describe('scores held for a look', () => {
  it('are far past what the Expert CPU manages', () => {
    // Targets: a target each in under 3 s of game time. The Expert CPU needs 6.7 s a target at best.
    expect(suspicious('targets', 8, 8 * TARGET_MIN_TICKS_EACH - 1)).toBe(true);
    expect(suspicious('targets', 8, 8 * TARGET_MIN_TICKS_EACH)).toBe(false);
    expect(suspicious('targets', 8, 2664)).toBe(false); // the Expert CPU's best of 12 days
    expect(suspicious('targets', 0, 0)).toBe(false);
    expect(suspicious('targets', TARGET_COUNT + 1, 99999)).toBe(true); // more targets than there are
    // Rope Race: under 4 s round the course. The shortest course takes the Expert CPU 6.7 s.
    expect(suspicious('rope', ROPE_MIN_TICKS - 1, 0)).toBe(true);
    expect(suspicious('rope', ROPE_MIN_TICKS, 0)).toBe(false);
    expect(suspicious('rope', 336, 0)).toBe(false);
    expect(suspicious('rope', -1, 0)).toBe(false); // no finish: not a score at all
  });

  it('keep their place (nobody moves up) and are marked held in the plan', () => {
    const rows = [score('bot', 8, 100, 1), score('a', 7, 3000, 2), score('b', 6, 3000, 3)];
    const plan = planWeek({ scores: rows, gold: [], facts: facts('bot', 'a', 'b'), now: NOW });
    expect(plan.map((p) => [p.userId, p.place, p.coins, p.held !== null])).toEqual([['bot', 1, 100, true], ['a', 2, 60, false], ['b', 3, 40, false]]);
  });
});

// --------------------------------------------------------------------------------------------
// Settling a week against a real Postgres (skipped unless TEST_DATABASE_URL is set).

const DB = process.env.TEST_DATABASE_URL;

describe.skipIf(!DB)('settling a week on the server (Postgres)', () => {
  // Its own schema, with the account and store tables the prizes lean on, so it can run beside the accounts tests.
  let db: Pool;
  const SETTLED_AT = new Date('2026-12-08T01:00:00Z');

  beforeAll(async () => {
    const setup = new Pool({ connectionString: DB });
    await setup.query('DROP SCHEMA IF EXISTS prizes_test CASCADE; CREATE SCHEMA prizes_test');
    await setup.end();
    db = new Pool({ connectionString: DB, options: '-c search_path=prizes_test' });
    await db.query('CREATE TABLE "user" (id text PRIMARY KEY, name text NOT NULL, email text NOT NULL, "emailVerified" boolean NOT NULL DEFAULT false, "createdAt" timestamptz NOT NULL DEFAULT now())');
    await migrate(db);
    await migrateChallenges(db);
    await migrateChallengePrizes(db);
  });
  afterAll(async () => {
    await db.end();
  });

  async function player(id: string, opts: { verified?: boolean; age?: number; matches?: number } = {}) {
    await db.query('INSERT INTO "user" (id, name, email, "emailVerified", "createdAt") VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', [
      id,
      `Name ${id}`,
      `${id}@example.com`,
      opts.verified ?? true,
      new Date(SETTLED_AT.getTime() - (opts.age ?? 60) * DAY),
    ]);
    await db.query('INSERT INTO player_stats (user_id, online_played, cpu_played) VALUES ($1, $2, 0) ON CONFLICT DO NOTHING', [id, opts.matches ?? 20]);
  }
  /** A run kept for a day (what saveRun does), set at a moment. */
  async function run(id: string, kind: ChallengeKind, day: string, value: number, ticks: number, at = `${day}T10:00:00Z`) {
    const s = kind === 'rope' ? ropeScore(value) : targetsScore(value, ticks);
    await db.query('INSERT INTO challenge_score (day, kind, user_id, score, value, ticks, at) VALUES ($1::date, $2, $3, $4, $5, $6, $7)', [day, kind, id, s, value, ticks, at]);
  }
  const coins = async (id: string) => Number((await db.query('SELECT coins FROM wallet WHERE user_id = $1', [id])).rows[0]?.coins ?? 0);
  const prizes = async (week: string) =>
    (await db.query(`SELECT kind, user_id, reason, place, coins, status FROM challenge_prize WHERE week = $1::date ORDER BY kind, reason DESC, place NULLS LAST, user_id`, [week])).rows.map(
      (x) => `${x.kind}:${x.user_id}:${x.reason}:${x.place}:${x.coins}:${x.status}`,
    );
  const settledKinds = async (week: string) => Number((await db.query('SELECT count(*) AS n FROM challenge_week WHERE week = $1::date', [week])).rows[0].n);

  it('pays the podium in free coins, once, skipping players who can’t win and ignoring runs outside the week', async () => {
    const W = '2026-11-02';
    for (const id of ['win', 'two', 'three']) await player(id);
    await player('fresh', { age: 2 });
    await player('nomail', { verified: false });
    await player('few', { matches: 3 });
    // The three who can't win score best.
    await run('fresh', 'targets', '2026-11-03', 8, 3000);
    await run('nomail', 'targets', '2026-11-04', 8, 3100);
    await run('few', 'targets', '2026-11-05', 8, 3200);
    await run('win', 'targets', '2026-11-02', 7, 3000);
    // A player's best of the week counts, whichever day; 'two' and 'three' tie, and 'two' set it first.
    await run('two', 'targets', '2026-11-04', 6, 3000, '2026-11-04T09:00:00Z');
    await run('two', 'targets', '2026-11-07', 4, 3000);
    await run('three', 'targets', '2026-11-08', 6, 3000, '2026-11-08T09:00:00Z');
    // Runs for the Sunday before and the Monday after belong to other weeks.
    await run('three', 'targets', '2026-11-01', 8, 4000);
    await run('three', 'targets', '2026-11-09', 8, 4000);

    const r = await settleWeek(db, W, SETTLED_AT);
    expect(r).toEqual({ paid: 3, held: 0, coins: 200 });
    expect(await prizes(W)).toEqual(['targets:win:place:1:100:paid', 'targets:two:place:2:60:paid', 'targets:three:place:3:40:paid']);
    expect([await coins('win'), await coins('two'), await coins('three')]).toEqual([100, 60, 40]);
    for (const id of ['fresh', 'nomail', 'few']) expect(await coins(id)).toBe(0);
    // Free coins, in a lot of their own (refunds and Japan's rules look at these).
    const lot = (await db.query('SELECT paid, coins, left_coins, value, purchase_id FROM coin_lot WHERE user_id = $1', ['win'])).rows;
    expect(lot).toEqual([{ paid: false, coins: 100, left_coins: 100, value: 0, purchase_id: null }]);
    // Both challenges marked done.
    expect(await settledKinds(W)).toBe(2);
  });

  it('never pays a week twice, even asked again or at the same moment', async () => {
    const W = '2026-11-02';
    expect(await settleWeek(db, W, SETTLED_AT)).toBeNull();
    expect(await settleWeek(db, W, new Date(SETTLED_AT.getTime() + 5 * DAY))).toBeNull();
    expect(await coins('win')).toBe(100);
    expect((await prizes(W)).length).toBe(3);

    // Ten at once on a fresh week: one settles it, the rest find it done.
    const W2 = '2026-11-09';
    await player('solo');
    await run('solo', 'targets', '2026-11-10', 5, 4000);
    const all = await Promise.all(Array.from({ length: 10 }, () => settleWeek(db, W2, SETTLED_AT)));
    expect(all.filter((x) => x !== null)).toHaveLength(1);
    // (The Monday run of 'three' above is in this week, and best.)
    expect(await coins('solo')).toBe(60);
    expect(await prizes(W2)).toEqual(['targets:three:place:1:100:paid', 'targets:solo:place:2:60:paid']);
    expect(await settledKinds(W2)).toBe(2);
    // An empty week settles too (and says so), so it isn't looked at again.
    expect(await settleWeek(db, '2026-10-12', SETTLED_AT)).toEqual({ paid: 0, held: 0, coins: 0 });
    expect(await settleWeek(db, '2026-10-12', SETTLED_AT)).toBeNull();
    await expect(settleWeek(db, '2026-11-10', SETTLED_AT)).rejects.toThrow(); // not a Monday
  });

  it('caps a player at 140 coins a week across both challenges', async () => {
    const W = '2026-11-16';
    await player('star');
    await player('second');
    for (let d = 16; d <= 22; d++) {
      await run('star', 'targets', `2026-11-${d}`, 8, 3000);
      await run('star', 'rope', `2026-11-${d}`, 400, 0);
    }
    await run('second', 'rope', '2026-11-18', 600, 0);
    const r = await settleWeek(db, W, SETTLED_AT);
    // First in both would be 200, and gold in both 40 more: the podium first, cut at 140, and no gold left.
    expect(await prizes(W)).toEqual(['rope:star:place:1:40:paid', 'rope:second:place:2:60:paid', 'targets:star:place:1:100:paid']);
    expect(await coins('star')).toBe(140);
    expect(await coins('second')).toBe(60);
    expect(r).toEqual({ paid: 3, held: 0, coins: 200 });
  });

  it('pays a gold week (gold on five days) to players below the podium, once a week per challenge', async () => {
    const W = '2026-11-23';
    for (let i = 0; i < 12; i++) await player(`f${i}`);
    for (const id of ['g5', 'g4', 'g5low']) await player(id);
    await player('inel', { verified: false });
    for (let i = 0; i < 12; i++) await run(`f${i}`, 'targets', '2026-11-24', 8, 4000 + i);
    for (let d = 23; d <= 27; d++) await run('g5', 'targets', `2026-11-${d}`, 6, 5000);
    for (let d = 23; d <= 26; d++) await run('g4', 'targets', `2026-11-${d}`, 6, 5000);
    for (let d = 23; d <= 27; d++) await run('g5low', 'targets', `2026-11-${d}`, 5, 5000);
    for (let d = 23; d <= 29; d++) await run('inel', 'targets', `2026-11-${d}`, 8, 3990);
    await settleWeek(db, W, SETTLED_AT);
    const got = await prizes(W);
    expect(got.filter((x) => x.includes(':place:'))).toHaveLength(10);
    // 'g5' is 14th on the board: no place, but a gold week. The other gold-ish players and the player who can't win get nothing.
    expect(got.filter((x) => x.includes(':gold:'))).toEqual(['targets:g5:gold:null:20:paid']);
    expect(await coins('g5')).toBe(20);
    for (const id of ['g4', 'g5low', 'inel']) expect(await coins(id)).toBe(0);
    expect(await coins('f0')).toBe(100);
    expect(await coins('f1')).toBe(60);
    expect(await coins('f9')).toBe(20);
    expect(await coins('f10')).toBe(0);
  });

  it('holds a score nobody could play by hand: not paid, its place kept, and the owner pays or drops it', async () => {
    const W = '2026-11-30';
    for (const id of ['bot', 'bot2', 'real']) await player(id);
    await run('bot', 'targets', '2026-12-01', 8, 900);
    await run('bot2', 'targets', '2026-12-02', 8, 1000);
    await run('real', 'targets', '2026-12-03', 7, 3000);
    const r = await settleWeek(db, W, SETTLED_AT);
    expect(r).toEqual({ paid: 1, held: 2, coins: 40 });
    expect(await prizes(W)).toEqual(['targets:bot:place:1:100:held', 'targets:bot2:place:2:60:held', 'targets:real:place:3:40:paid']);
    expect([await coins('bot'), await coins('bot2'), await coins('real')]).toEqual([0, 0, 40]);
    // The winner isn't told of a prize that's waiting.
    expect(await challengeNews(db, 'bot')).toBeNull();

    const held = await heldPrizes(db);
    expect(held.map((h) => [h.name, h.email, h.week, h.kind, h.place, h.coins, h.value, h.ticks])).toEqual([
      ['Name bot', 'bot@example.com', W, 'targets', 1, 100, 8, 900],
      ['Name bot2', 'bot2@example.com', W, 'targets', 2, 60, 8, 1000],
    ]);
    expect(held[0].why).not.toBe('');

    expect(await decideHeld(db, held[0].id, 'pay')).toBe('ok');
    expect(await coins('bot')).toBe(100);
    // Pressing it again (or Drop after Pay) does nothing.
    expect(await decideHeld(db, held[0].id, 'pay')).toBe('gone');
    expect(await decideHeld(db, held[0].id, 'drop')).toBe('gone');
    expect(await coins('bot')).toBe(100);
    expect(await decideHeld(db, held[1].id, 'drop')).toBe('ok');
    expect(await decideHeld(db, held[1].id, 'pay')).toBe('gone');
    expect(await coins('bot2')).toBe(0);
    expect(await decideHeld(db, 999999, 'pay')).toBe('gone');
    expect(await heldPrizes(db)).toEqual([]);
    // Paid now, so told (once). A dropped one is never told.
    expect(await challengeNews(db, 'bot')).toEqual({ coins: 100, wins: [{ kind: 'targets', reason: 'place', place: 1, coins: 100 }] });
    expect(await challengeNews(db, 'bot')).toBeNull();
    expect(await challengeNews(db, 'bot2')).toBeNull();
  });

  it('tells winners once, with everything paid since they last looked', async () => {
    expect(await challengeNews(db, 'star')).toEqual({
      coins: 140,
      wins: [
        { kind: 'targets', reason: 'place', place: 1, coins: 100 },
        { kind: 'rope', reason: 'place', place: 1, coins: 40 },
      ],
    });
    expect(await challengeNews(db, 'star')).toBeNull();
    const win = await challengeNews(db, 'win');
    expect(win).toEqual({ coins: 100, wins: [{ kind: 'targets', reason: 'place', place: 1, coins: 100 }] });
    expect(await challengeNews(db, 'nobody')).toBeNull();
  });

  it('shows a player their week, and the board with prizes beside the places', async () => {
    const standings = new Standings(db, 0);
    const now = new Date('2026-11-25T12:00:00Z');
    // 'f0' was second on the board's list (the player who can't win is first) but first for the prizes.
    const f0 = await challengeStatus(db, standings, 'f0', now);
    expect(f0.week).toBe('2026-11-23');
    expect(f0.ends).toBe('2026-11-30T00:00:00.000Z');
    expect(f0.eligible.ok).toBe(true);
    expect(f0.kinds.find((k) => k.kind === 'targets')).toEqual({ kind: 'targets', best: { value: 8, ticks: 4000 }, place: 2, prize: 100, gold: 1 });
    expect(f0.kinds.find((k) => k.kind === 'rope')).toEqual({ kind: 'rope', best: null, place: null, prize: 0, gold: 0 });
    const g5 = await challengeStatus(db, standings, 'g5', now);
    expect(g5.kinds[0]).toMatchObject({ kind: 'targets', best: { value: 6, ticks: 5000 }, gold: 5, prize: 0 });
    // Last week's result: what the latest settled week paid them.
    expect(g5.last).toEqual({ week: '2026-11-23', wins: [{ kind: 'targets', reason: 'gold', place: null, coins: 20, held: false }] });
    // A player who can't win yet is told why, and sees no prize.
    const inel = await challengeStatus(db, standings, 'inel', now);
    expect(inel.eligible).toMatchObject({ ok: false, missing: ['email'] });
    expect(inel.kinds[0]).toMatchObject({ place: 1, prize: 0, gold: 7 });
    expect(inel.last).toBeUndefined();

    const board = await weekBoard(standings, db, 'targets', '2026-11-23', 'g5');
    expect(board.rows.slice(0, 4).map((r) => [r.rank, r.name, r.prize])).toEqual([
      [1, 'Name inel', undefined],
      [2, 'Name f0', 100],
      [3, 'Name f1', 60],
      [4, 'Name f2', 40],
    ]);
    expect(board.rows.filter((r) => r.prize).length).toBe(10);
    expect(board.rows.find((r) => r.rank === 11)?.prize).toBe(20); // 11th on the board, 10th for prizes
    expect(board.rows.find((r) => r.rank === 12)?.prize).toBeUndefined();
    expect(board.me).toMatchObject({ rank: 15, name: 'Name g5', you: true }); // after g4, who set the same score at the same moment
    expect(board.prizes).toEqual(PODIUM_COINS);
    // Nobody signed in: no "you".
    expect((await weekBoard(standings, db, 'targets', '2026-11-23')).me).toBeNull();
  });

  it('takes the records with the account', async () => {
    expect((await db.query(`SELECT 1 FROM challenge_prize WHERE user_id = 'two'`)).rowCount).toBe(1);
    await db.query(`DELETE FROM "user" WHERE id = 'two'`);
    expect((await db.query(`SELECT 1 FROM challenge_prize WHERE user_id = 'two'`)).rowCount).toBe(0);
    expect((await db.query(`SELECT 1 FROM challenge_score WHERE user_id = 'two'`)).rowCount).toBe(0);
  });

  it('settles the week that has just closed when asked, and only then', async () => {
    // Prizes start with the week this first ran in: pretend that was the week of 30 Nov.
    await db.query(`UPDATE done_once SET at = '2026-11-30T12:00:00Z' WHERE name = 'challenge_prizes_start'`);
    await db.query(`DELETE FROM challenge_week WHERE week = '2026-11-30'`);
    await db.query(`DELETE FROM challenge_prize WHERE week = '2026-11-30'`);
    await run('real', 'targets', '2026-12-04', 7, 3000, '2026-12-04T10:00:00Z');
    const before = await coins('real');
    // Monday 7 Dec (Sunday's runs can still come in): nothing closed that can pay.
    expect(await settleDue(db, new Date('2026-12-07T10:00:00Z'))).toEqual([]);
    // Tuesday 8 Dec: the week of 30 Nov is settled.
    expect(await settleDue(db, new Date('2026-12-08T00:00:00Z'))).toEqual(['2026-11-30']);
    expect((await prizes('2026-11-30')).some((x) => x.startsWith('targets:real:place'))).toBe(true);
    expect(await coins('real')).toBeGreaterThan(before);
    // Asked again (every request does), nothing more happens.
    const after = await coins('real');
    expect(await settleDue(db, new Date('2026-12-08T09:00:00Z'))).toEqual([]);
    expect(await settleDue(db, new Date('2026-12-09T09:00:00Z'))).toEqual([]);
    expect(await coins('real')).toBe(after);
    // A week after that, the next one (and weeks before the start are never touched).
    await db.query(`DELETE FROM challenge_week WHERE week = '2026-11-23'`);
    await db.query(`DELETE FROM challenge_prize WHERE week = '2026-11-23'`);
    expect(await settleDue(db, new Date('2026-12-15T09:00:00Z'))).toEqual(['2026-12-07']);
    expect(await prizes('2026-11-23')).toEqual([]);
  });
});
