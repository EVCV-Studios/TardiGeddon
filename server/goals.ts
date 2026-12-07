// Today's goals and Moss stamps on the server (the rules are src/shop/goals.ts,
// the plan docs/ENGAGEMENT.md §10). The server counts and pays; the game shows.
//
// - A player's goals for the day are made the first time they look (or play).
// - A match (or daily challenge run) moves every open goal; one that reaches
//   its target pays its Slime in the same transaction, once: `paid` flips from
//   false to true inside a row lock, so running this twice can't pay twice.
// - One Moss stamp per day a match is finished; every 7th pays Slime, again
//   by comparing with what was paid.
// - Matches against the CPU are reported by the game, so what any day can pay
//   is capped by design: three goals a day and one stamp.

import type { Pool } from 'pg';
import { MAX_OPEN, GOAL_SLIME, GOALS, dailyGoals, advance, stampSlime, type GoalFacts, type TodayShown } from '../src/shop/goals';

export async function migrateGoals(db: Pool): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS player_goal (
      user_id  text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      day      date NOT NULL,
      goal_id  text NOT NULL,
      progress integer NOT NULL DEFAULT 0,
      -- Paid when done (so "paid" is "done").
      paid     boolean NOT NULL DEFAULT false,
      PRIMARY KEY (user_id, day, goal_id)
    );
    CREATE TABLE IF NOT EXISTS player_stamps (
      user_id     text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      stamps      integer NOT NULL DEFAULT 0,
      last_day    date,
      -- Sevens of stamps whose Slime has been paid.
      paid_sevens integer NOT NULL DEFAULT 0
    );
  `);
}

/** Goal records are kept this many days (Privacy Policy 5.1.4B); the stamp count stays. */
export const GOAL_KEEP_DAYS = 30;

/** Remove goal records older than GOAL_KEEP_DAYS (hourly, with the other purges). Slime already paid stays paid. */
export async function purgeGoals(db: Pool, now = new Date()): Promise<void> {
  await db.query('DELETE FROM player_goal WHERE day < $1::date - $2::int', [goalDay(now), GOAL_KEEP_DAYS]);
}

/** Today's date in UTC ("2026-12-07"): the same day the daily challenges use. */
export function goalDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

interface Row {
  day: string;
  goal_id: string;
  progress: number;
  paid: boolean;
}

/** The goals open now: today's, then up to MAX_OPEN − 3 unfinished ones from earlier days (newest first). */
async function openRows(q: Pick<Pool, 'query'>, userId: string, day: string): Promise<Row[]> {
  const r = await q.query<Row>(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day, goal_id, progress, paid FROM player_goal
      WHERE user_id = $1 AND (day = $2::date OR (day < $2::date AND NOT paid))
      ORDER BY day DESC, goal_id`,
    [userId, day],
  );
  const today = r.rows.filter((x) => x.day === day && GOALS[x.goal_id]);
  const older = r.rows.filter((x) => x.day !== day && GOALS[x.goal_id]).slice(0, Math.max(0, MAX_OPEN - 3));
  return [...today, ...older];
}

/** Make today's three goals for the player if they aren't there yet (safe to run twice). */
async function ensureToday(q: Pick<Pool, 'query'>, userId: string, day: string): Promise<void> {
  for (const g of dailyGoals(day)) {
    await q.query(
      `INSERT INTO player_goal (user_id, day, goal_id) SELECT $1, $2::date, $3 WHERE EXISTS (SELECT 1 FROM "user" WHERE id = $1) ON CONFLICT DO NOTHING`,
      [userId, day, g.id],
    );
  }
}

/** What /api/me says: today's goals and the stamps. */
export async function todayStatus(db: Pool, userId: string, now = new Date()): Promise<TodayShown> {
  const day = goalDay(now);
  await ensureToday(db, userId, day);
  const rows = await openRows(db, userId, day);
  const s = await db.query<{ stamps: number }>('SELECT stamps FROM player_stamps WHERE user_id = $1', [userId]);
  return {
    day,
    stamps: s.rows[0]?.stamps ?? 0,
    goals: rows.map((x) => ({ id: x.goal_id, progress: x.progress, target: GOALS[x.goal_id].target, done: x.paid, ...(x.day !== day ? { carried: true } : {}) })),
  };
}

export interface GoalPayout {
  /** Goals finished by this match. */
  done: string[];
  /** Slime paid for goals and stamps. */
  slime: number;
}

/**
 * A finished match (or today's daily challenge run): move the open goals, pay
 * the ones that finish, and add the day's stamp. Returns what it paid.
 */
export async function recordGoals(db: Pool, userId: string, facts: GoalFacts, now = new Date()): Promise<GoalPayout> {
  const day = goalDay(now);
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await ensureToday(c, userId, day);
    // Lock the player's rows so two matches ending together can't both count a goal as unpaid.
    await c.query('SELECT 1 FROM player_goal WHERE user_id = $1 FOR UPDATE', [userId]);
    const done: string[] = [];
    let slime = 0;
    for (const x of await openRows(c, userId, day)) {
      if (x.paid) continue;
      const goal = GOALS[x.goal_id];
      const next = advance(goal, x.progress, facts);
      if (next === x.progress) continue;
      const finished = next >= goal.target;
      const up = await c.query(
        `UPDATE player_goal SET progress = $4::int, paid = $5 WHERE user_id = $1 AND day = $2::date AND goal_id = $3 AND NOT paid`,
        [userId, x.day, x.goal_id, next, finished],
      );
      if (finished && up.rowCount) {
        done.push(x.goal_id);
        slime += GOAL_SLIME;
      }
    }
    // The day's Moss stamp.
    const st = await c.query<{ stamps: number; paid_sevens: number }>(
      `INSERT INTO player_stamps (user_id, stamps, last_day) SELECT $1, 1, $2::date WHERE EXISTS (SELECT 1 FROM "user" WHERE id = $1)
       ON CONFLICT (user_id) DO UPDATE SET stamps = player_stamps.stamps + 1, last_day = $2::date
         WHERE player_stamps.last_day IS DISTINCT FROM $2::date
       RETURNING stamps, paid_sevens`,
      [userId, day],
    );
    if (st.rows[0]) {
      const owed = stampSlime(st.rows[0].stamps, st.rows[0].paid_sevens);
      if (owed.slime > 0) {
        await c.query('UPDATE player_stamps SET paid_sevens = $2 WHERE user_id = $1', [userId, owed.sevens]);
        slime += owed.slime;
      }
    }
    if (slime > 0) {
      await c.query(`INSERT INTO wallet (user_id, slime) VALUES ($1, $2::int) ON CONFLICT (user_id) DO UPDATE SET slime = wallet.slime + $2::int`, [userId, slime]);
    }
    await c.query('COMMIT');
    return { done, slime };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
