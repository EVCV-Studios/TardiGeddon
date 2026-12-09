// Weekly challenge prizes on the server (rules and numbers: src/challenge/prizes.ts,
// plan: docs/SHOP_REWORK.md §4b). Scores are the ones server/challenges.ts kept
// after playing each run back itself; this only works out who won, once a
// week has closed, and pays free coins (grantFreeCoins).
//
// - A closed week is settled once, lazily: the first request after it has
//   closed (and an hourly timer, for quiet days) calls settleDue. Settling is
//   one transaction under a lock per week: it writes every payout, pays the
//   ones that are clear, and marks the week done, so running it twice (or two
//   at once) can't pay twice. challenge_prize is unique per week, challenge,
//   player and reason, as a second guard.
// - Scores nobody could set by hand are held, not paid; the owner pays or
//   drops them on the Sales page.
// - Winners are told once, by a pop-up the next time the game loads their
//   account (challengeNews).

import type { Pool, PoolClient } from 'pg';
import { CHALLENGE_KINDS, type ChallengeKind } from '../src/challenge/meta';
import {
  GOLD_DAYS_NEEDED,
  PODIUM_COINS,
  addDays,
  countGold,
  eligibility,
  isWeek,
  lastClosedWeek,
  placings,
  planWeek,
  thisWeek,
  weekEnd,
  weekOf,
  type ChallengeNews,
  type ChallengePrizeStatus,
  type GoldDays,
  type HeldPrize,
  type KindStatus,
  type PayoutReason,
  type PlayerFacts,
  type Placing,
  type WeekResult,
  type WeekScore,
} from '../src/challenge/prizes';
import { BOARD_SIZE, type BoardRow } from './challenges';
import { grantFreeCoins } from './store';

/** Most players looked at for one challenge in one week (a board is never longer than this in practice). */
const MAX_PLAYERS = 5000;
/** How long a live board is kept before asking the database again. */
const CACHE_MS = 30_000;
/** Weeks settled in one go after a long quiet spell. */
const CATCH_UP_WEEKS = 8;

export async function migrateChallengePrizes(db: Pool): Promise<void> {
  await db.query(`
    -- A week's prizes, settled: one row per challenge, so a week is never settled twice.
    CREATE TABLE IF NOT EXISTS challenge_week (
      week       date NOT NULL,
      kind       text NOT NULL,
      settled_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (week, kind)
    );
    -- What each player won: a podium place or a gold week. 'held' waits for the owner (Sales page): paid or dropped there.
    CREATE TABLE IF NOT EXISTS challenge_prize (
      id         bigserial PRIMARY KEY,
      week       date NOT NULL,
      kind       text NOT NULL,
      user_id    text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      reason     text NOT NULL,
      place      integer,
      coins      integer NOT NULL,
      -- The score behind a podium place, for the owner's look.
      value      integer,
      ticks      integer,
      score      bigint,
      status     text NOT NULL,
      held_why   text,
      -- Whether the winner has been told (the game's pop-up).
      told       boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      decided_at timestamptz,
      UNIQUE (week, kind, user_id, reason)
    );
    CREATE INDEX IF NOT EXISTS challenge_prize_user ON challenge_prize (user_id, week DESC);
    CREATE INDEX IF NOT EXISTS challenge_prize_held ON challenge_prize (status) WHERE status = 'held';
  `);
  // Prizes start with the week this first ran in: weeks before it are never settled.
  await db.query(`INSERT INTO done_once (name) VALUES ('challenge_prizes_start') ON CONFLICT DO NOTHING`);
}

/** The first week that pays (the one under way when prizes first ran). */
async function startWeek(db: Pool | PoolClient): Promise<string> {
  const r = await db.query<{ at: Date }>(`SELECT at FROM done_once WHERE name = 'challenge_prizes_start'`);
  return r.rows[0] ? weekOf(new Date(r.rows[0].at).toISOString().slice(0, 10)) : thisWeek(new Date());
}

// ------------------------------------------------------------------ reading

const KINDS = CHALLENGE_KINDS as readonly string[];

interface ScoreRow {
  kind: ChallengeKind;
  user_id: string;
  score: string;
  value: number;
  ticks: number;
  at: Date;
}

/** Every player's best run of the week, per challenge (an unfinished Rope Race isn't a score). */
async function weekScores(db: Pool | PoolClient, week: string, kind: ChallengeKind | null = null, limit = MAX_PLAYERS): Promise<WeekScore[]> {
  const r = await db.query<ScoreRow>(
    `SELECT kind, user_id, score, value, ticks, at FROM (
       SELECT b.*, row_number() OVER (PARTITION BY kind ORDER BY score DESC, at, user_id) AS n FROM (
         SELECT DISTINCT ON (kind, user_id) kind, user_id, score, value, ticks, at
           FROM challenge_score
          WHERE day >= $1::date AND day <= $2::date AND score >= 0 AND ($4::text IS NULL OR kind = $4)
          ORDER BY kind, user_id, score DESC, at
       ) b
     ) r WHERE n <= $3`,
    [week, addDays(week, 6), limit, kind],
  );
  return r.rows
    .filter((x) => KINDS.includes(x.kind))
    .map((x) => ({ userId: x.user_id, kind: x.kind, value: x.value, ticks: x.ticks, score: Number(x.score), at: new Date(x.at).getTime() }));
}

/** Players with enough runs in the week to be gold, with how many of their days were gold. */
async function goldDaysOf(db: Pool | PoolClient, week: string): Promise<GoldDays[]> {
  const r = await db.query<{ kind: ChallengeKind; user_id: string; day: string; value: number }>(
    `SELECT s.kind, s.user_id, to_char(s.day, 'YYYY-MM-DD') AS day, s.value
       FROM challenge_score s
      WHERE s.day >= $1::date AND s.day <= $2::date
        AND (s.kind, s.user_id) IN (
          SELECT kind, user_id FROM challenge_score WHERE day >= $1::date AND day <= $2::date GROUP BY kind, user_id HAVING count(*) >= $3
        )`,
    [week, addDays(week, 6), GOLD_DAYS_NEEDED],
  );
  const by = new Map<string, { kind: ChallengeKind; userId: string; runs: { day: string; value: number }[] }>();
  for (const x of r.rows) {
    if (!KINDS.includes(x.kind)) continue;
    const key = `${x.kind}:${x.user_id}`;
    const g = by.get(key) ?? { kind: x.kind, userId: x.user_id, runs: [] };
    g.runs.push({ day: x.day, value: x.value });
    by.set(key, g);
  }
  return [...by.values()].map((g) => ({ kind: g.kind, userId: g.userId, days: countGold(g.kind, g.runs) }));
}

/** What the rules need to know about these accounts (an account that has gone isn't in the answer, so can't win). */
async function playerFacts(db: Pool | PoolClient, ids: readonly string[]): Promise<Map<string, PlayerFacts>> {
  const out = new Map<string, PlayerFacts>();
  if (!ids.length) return out;
  const r = await db.query<{ id: string; verified: boolean; created: Date; matches: number }>(
    `SELECT u.id, u."emailVerified" AS verified, u."createdAt" AS created, (coalesce(p.online_played, 0) + coalesce(p.cpu_played, 0))::int AS matches
       FROM "user" u LEFT JOIN player_stats p ON p.user_id = u.id
      WHERE u.id = ANY($1::text[])`,
    [[...new Set(ids)]],
  );
  for (const x of r.rows) out.set(x.id, { emailVerified: x.verified === true, createdAt: new Date(x.created).getTime(), matches: x.matches });
  return out;
}

// ------------------------------------------------------------------ settling

export interface SettleResult {
  /** Payouts paid now, and ones held for the owner. */
  paid: number;
  held: number;
  /** Coins paid now. */
  coins: number;
}

/**
 * Settle one closed week: pay its prizes, once. Returns null if it was settled
 * already (by this or another request). Pass `now` only in tests; it decides
 * whether accounts are old enough.
 */
export async function settleWeek(db: Pool, week: string, now: Date = new Date()): Promise<SettleResult | null> {
  if (!isWeek(week)) throw new Error('not a week');
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`challenge_week:${week}`]);
    if ((await c.query('SELECT 1 FROM challenge_week WHERE week = $1::date', [week])).rowCount) {
      await c.query('ROLLBACK');
      return null;
    }
    const scores = await weekScores(c, week);
    const gold = await goldDaysOf(c, week);
    const facts = await playerFacts(c, [...scores.map((s) => s.userId), ...gold.map((g) => g.userId)]);
    const plan = planWeek({ scores, gold, facts, now: now.getTime() });
    const result: SettleResult = { paid: 0, held: 0, coins: 0 };
    for (const p of plan) {
      const held = p.held !== null;
      await c.query(
        `INSERT INTO challenge_prize (week, kind, user_id, reason, place, coins, value, ticks, score, status, held_why)
         VALUES ($1::date, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [week, p.kind, p.userId, p.reason, p.place, p.coins, p.value, p.ticks, p.score, held ? 'held' : 'paid', p.held],
      );
      if (held) result.held++;
      else {
        await grantFreeCoins(c, p.userId, p.coins);
        result.paid++;
        result.coins += p.coins;
      }
    }
    for (const kind of CHALLENGE_KINDS) await c.query('INSERT INTO challenge_week (week, kind) VALUES ($1::date, $2)', [week, kind]);
    await c.query('COMMIT');
    return result;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

/** Settle every closed week that hasn't been (normally one, the week that just ended). Returns the weeks settled now. */
export async function settleDue(db: Pool, now: Date = new Date()): Promise<string[]> {
  const last = lastClosedWeek(now);
  const first = [await startWeek(db), addDays(last, -7 * (CATCH_UP_WEEKS - 1))].sort().pop()!;
  if (first > last) return [];
  const done = new Set((await db.query<{ week: string }>(`SELECT to_char(week, 'YYYY-MM-DD') AS week FROM challenge_week WHERE week >= $1::date`, [first])).rows.map((x) => x.week));
  const settled: string[] = [];
  for (let w = first; w <= last; w = addDays(w, 7)) {
    if (done.has(w)) continue;
    if (await settleWeek(db, w, now)) settled.push(w);
  }
  return settled;
}

// ------------------------------------------------------------ the live week

interface Standing {
  placings: Placing[];
}

/**
 * The week so far, per challenge: everyone's best, ranked, with who would win
 * what if it ended now. Kept for a few seconds (the Free stuff page and boards
 * ask often) and dropped whenever a run comes in.
 */
export class Standings {
  private cache = new Map<string, { at: number; ready: Promise<Standing> }>();

  constructor(
    private readonly db: Pool,
    private readonly ttl = CACHE_MS,
  ) {}

  clear(): void {
    this.cache.clear();
  }

  get(week: string, kind: ChallengeKind, now = Date.now()): Promise<Standing> {
    const key = `${week}:${kind}`;
    const hit = this.cache.get(key);
    if (hit && now - hit.at < this.ttl) return hit.ready;
    const ready = this.load(week, kind, now);
    this.cache.set(key, { at: now, ready });
    // A failed read isn't kept.
    ready.catch(() => this.cache.delete(key));
    return ready;
  }

  private async load(week: string, kind: ChallengeKind, now: number): Promise<Standing> {
    const scores = await weekScores(this.db, week, kind);
    const facts = await playerFacts(this.db, scores.map((s) => s.userId));
    return { placings: placings(scores, facts, now) };
  }
}

/** A week's board for one challenge (the game's "This week" view): the top places with their prizes, and the asker's own place. */
export async function weekBoard(standings: Standings, db: Pool, kind: ChallengeKind, week: string, userId?: string): Promise<{ rows: BoardRow[]; me: BoardRow | null; prizes: readonly number[] }> {
  const all = (await standings.get(week, kind)).placings;
  const top = all.slice(0, BOARD_SIZE);
  const mine = userId ? all.find((p) => p.userId === userId) : undefined;
  const ids = [...top.map((p) => p.userId), ...(mine ? [mine.userId] : [])];
  const names = new Map<string, string>();
  if (ids.length) for (const x of (await db.query<{ id: string; name: string }>('SELECT id, name FROM "user" WHERE id = ANY($1::text[])', [[...new Set(ids)]])).rows) names.set(x.id, x.name);
  const row = (p: Placing): BoardRow => ({
    rank: p.rank,
    name: names.get(p.userId) ?? '',
    value: p.value,
    ticks: p.ticks,
    ...(p.coins ? { prize: p.coins } : {}),
    ...(p.userId === userId ? { you: true } : {}),
  });
  const rows = top.map(row);
  return { rows, me: mine ? (rows.find((r) => r.you) ?? row(mine)) : null, prizes: PODIUM_COINS };
}

/** This player's week for GET /api/me: their best and place in each challenge, gold days so far, whether they can win coins, and last week's result. */
export async function challengeStatus(db: Pool, standings: Standings, userId: string, now: Date = new Date()): Promise<ChallengePrizeStatus> {
  const week = thisWeek(now);
  const facts = (await playerFacts(db, [userId])).get(userId);
  const mine = await db.query<{ kind: ChallengeKind; day: string; value: number; ticks: number; score: string }>(
    `SELECT kind, to_char(day, 'YYYY-MM-DD') AS day, value, ticks, score FROM challenge_score WHERE user_id = $1 AND day >= $2::date AND day <= $3::date`,
    [userId, week, addDays(week, 6)],
  );
  const kinds: KindStatus[] = [];
  for (const kind of CHALLENGE_KINDS) {
    const runs = mine.rows.filter((x) => x.kind === kind);
    const best = runs.filter((x) => Number(x.score) >= 0).sort((a, b) => Number(b.score) - Number(a.score))[0];
    const placing = best ? (await standings.get(week, kind, now.getTime())).placings.find((p) => p.userId === userId) : undefined;
    kinds.push({
      kind,
      best: best ? { value: best.value, ticks: best.ticks } : null,
      place: placing?.rank ?? null,
      prize: placing?.coins ?? 0,
      gold: countGold(kind, runs),
    });
  }
  const status: ChallengePrizeStatus = { week, ends: weekEnd(week).toISOString(), eligible: eligibility(facts, now.getTime()), kinds };
  const last = await lastResult(db, userId);
  if (last) status.last = last;
  return status;
}

/** The player's prizes from the latest week that paid them anything (a dropped prize isn't shown). */
async function lastResult(db: Pool, userId: string): Promise<WeekResult | null> {
  const r = await db.query<{ week: string; kind: ChallengeKind; reason: PayoutReason; place: number | null; coins: number; status: string }>(
    `SELECT to_char(week, 'YYYY-MM-DD') AS week, kind, reason, place, coins, status FROM challenge_prize
      WHERE user_id = $1 AND status <> 'dropped'
        AND week = (SELECT max(week) FROM challenge_prize WHERE user_id = $1 AND status <> 'dropped')
      ORDER BY reason DESC, kind`,
    [userId],
  );
  if (!r.rows.length) return null;
  return { week: r.rows[0].week, wins: r.rows.filter((x) => KINDS.includes(x.kind)).map((x) => ({ kind: x.kind, reason: x.reason, place: x.place, coins: x.coins, held: x.status === 'held' })) };
}

/** Prizes paid since the player last looked (told once: asking again gives nothing). Null if none. */
export async function challengeNews(db: Pool, userId: string): Promise<ChallengeNews | null> {
  const r = await db.query<{ kind: ChallengeKind; reason: PayoutReason; place: number | null; coins: number }>(
    `UPDATE challenge_prize SET told = true WHERE user_id = $1 AND status = 'paid' AND NOT told RETURNING kind, reason, place, coins`,
    [userId],
  );
  if (!r.rowCount) return null;
  const wins = r.rows.filter((x) => KINDS.includes(x.kind)).sort((a, b) => b.coins - a.coins || (a.kind < b.kind ? -1 : 1));
  return { coins: wins.reduce((s, x) => s + x.coins, 0), wins };
}

// ---------------------------------------------------------- the owner's look

/** Prizes held for a look, oldest first (the Sales page). */
export async function heldPrizes(db: Pool): Promise<HeldPrize[]> {
  const r = await db.query<{ id: string; week: string; kind: ChallengeKind; place: number | null; coins: number; value: number | null; ticks: number | null; why: string | null; name: string; email: string; at: Date }>(
    `SELECT p.id, to_char(p.week, 'YYYY-MM-DD') AS week, p.kind, p.place, p.coins, p.value, p.ticks, p.held_why AS why, u.name, u.email, p.created_at AS at
       FROM challenge_prize p JOIN "user" u ON u.id = p.user_id
      WHERE p.status = 'held' ORDER BY p.created_at, p.id`,
  );
  return r.rows.map((x) => ({ id: Number(x.id), week: x.week, kind: x.kind, place: x.place, coins: x.coins, value: x.value, ticks: x.ticks, why: x.why ?? '', name: x.name, email: x.email, at: new Date(x.at).toISOString() }));
}

/**
 * The owner's decision on a held prize: pay it (free coins, and the winner is
 * told) or drop it (nothing is paid, the place stays empty). 'gone' if it
 * isn't held (decided already, or never there): safe to press twice.
 */
export async function decideHeld(db: Pool, id: number, action: 'pay' | 'drop'): Promise<'ok' | 'gone'> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const r = await c.query<{ user_id: string; coins: number }>(
      // A dropped prize is never told about: there's nothing to say.
      `UPDATE challenge_prize SET status = $2, decided_at = now(), told = $3 WHERE id = $1 AND status = 'held' RETURNING user_id, coins`,
      [id, action === 'pay' ? 'paid' : 'dropped', action === 'drop'],
    );
    if (r.rowCount !== 1) {
      await c.query('ROLLBACK');
      return 'gone';
    }
    if (action === 'pay') await grantFreeCoins(c, r.rows[0].user_id, r.rows[0].coins);
    await c.query('COMMIT');
    return 'ok';
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
