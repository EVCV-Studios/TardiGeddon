// Online tries and the wish list on the server (rules in src/shop/tryOn.ts, plan in
// docs/SHOP_REWORK.md §3).
//
// - A signed-in player gets ONLINE_TRIES online tries ever: one look worn for one
//   online match. Each one used is a row in `online_try`, counted per account, so a
//   second device or a reinstall doesn't reset them. The cap is enforced here, inside
//   a transaction holding a per-account lock, never from what a client says.
// - The wish list is up to WISH_MAX looks, saved on the account.
// Both tables go when the account is deleted (ON DELETE CASCADE).

import type { Pool } from 'pg';
import { ONLINE_TRIES, cleanWishes } from '../src/shop/tryOn';

export async function migrateTryOn(db: Pool): Promise<void> {
  await db.query(`
    -- One row per online try used (a look worn for one online match).
    CREATE TABLE IF NOT EXISTS online_try (
      id      bigserial PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      item    text NOT NULL,
      at      timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS online_try_user ON online_try (user_id);
    -- The looks a player has pinned (♡), at most WISH_MAX, in the order they chose.
    CREATE TABLE IF NOT EXISTS wish_list (
      user_id    text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      items      jsonb NOT NULL DEFAULT '[]',
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

/** Online tries left, and the looks tried so far (oldest first, each once). */
export async function triesOf(db: Pick<Pool, 'query'>, userId: string): Promise<{ left: number; used: string[] }> {
  const r = await db.query<{ item: string }>('SELECT item FROM online_try WHERE user_id = $1 ORDER BY at, id', [userId]);
  return { left: Math.max(0, ONLINE_TRIES - r.rows.length), used: [...new Set(r.rows.map((x) => x.item))] };
}

/**
 * Use one online try on `item`. Returns the tries left afterwards, or null if there were none
 * (nothing recorded). Two matches starting together can't take more than ONLINE_TRIES: the
 * count and the insert happen under one lock for the account.
 */
export async function useTry(db: Pool, userId: string, item: string): Promise<number | null> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['online_try:' + userId]);
    const n = Number((await c.query<{ n: string }>('SELECT count(*) AS n FROM online_try WHERE user_id = $1', [userId])).rows[0].n);
    if (n >= ONLINE_TRIES) {
      await c.query('ROLLBACK');
      return null;
    }
    await c.query('INSERT INTO online_try (user_id, item) VALUES ($1, $2)', [userId, item]);
    await c.query('COMMIT');
    return ONLINE_TRIES - n - 1;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

/** The player's wish list (checked again on the way out: only looks that still exist). */
export async function wishesOf(db: Pick<Pool, 'query'>, userId: string): Promise<string[]> {
  const r = await db.query<{ items: unknown }>('SELECT items FROM wish_list WHERE user_id = $1', [userId]);
  return r.rows.length ? cleanWishes(r.rows[0].items) : [];
}

/** Save the wish list as given (already cleaned by cleanWishes) and say what was saved. */
export async function saveWishes(db: Pick<Pool, 'query'>, userId: string, wishes: string[]): Promise<string[]> {
  const items = cleanWishes(wishes);
  await db.query(
    `INSERT INTO wish_list (user_id, items) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET items = EXCLUDED.items, updated_at = now()`,
    [userId, JSON.stringify(items)],
  );
  return items;
}
