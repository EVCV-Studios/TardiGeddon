// Player levels on the server (src/shop/levels.ts has the numbers; the plan is
// docs/ENGAGEMENT.md §7). The server counts XP and pays; the game only shows.
//
// - XP comes from finished matches (online ones are counted by the server;
//   ones against the CPU are reported by the game, so they pay under a daily
//   cap, like Slime) and from one daily challenge run a day.
// - Each level pays Slime; a few pay coins, once, as free coins, and only to
//   an account with a confirmed email (the same rule as invite coins).
// - Accounts that played before levels began get their level from the
//   matches already on the account, paid once, in one pop-up.
// - A reward is paid by comparing the level with what was paid already, so
//   running any of this twice (or two at once) can't pay twice.

import type { Pool } from 'pg';
import { grantFreeCoins, type PlayerStats } from './store';
import { CHALLENGE_XP, CPU_XP_PER_DAY, catchUpXp, levelFor, rewardsBetween, xpFor, type LevelInfo, type MatchXp } from '../src/shop/levels';

export async function migrateLevels(db: Pool): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS player_xp (
      user_id          text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      xp               integer NOT NULL DEFAULT 0,
      -- Levels whose Slime has been paid, and whose coins have (coins wait for a confirmed email).
      slime_level      integer NOT NULL DEFAULT 1,
      coin_level       integer NOT NULL DEFAULT 1,
      -- The level the player was last told about (the pop-up).
      told_level       integer NOT NULL DEFAULT 1,
      cpu_xp_day       date,
      cpu_xp_today     integer NOT NULL DEFAULT 0,
      challenge_xp_day date
    );
  `);
}

/** Make sure the account has a row: from the matches it had played before levels, paid in one go. */
async function ensureRow(db: Pool, userId: string): Promise<void> {
  const have = await db.query('SELECT 1 FROM player_xp WHERE user_id = $1', [userId]);
  if (have.rowCount) return;
  const s = await db.query<Record<string, number>>('SELECT online_played, online_won, cpu_played, cpu_won, popped FROM player_stats WHERE user_id = $1', [userId]);
  const x = s.rows[0];
  const stats: Pick<PlayerStats, 'onlinePlayed' | 'onlineWon' | 'cpuPlayed' | 'cpuWon' | 'popped'> = x
    ? { onlinePlayed: x.online_played, onlineWon: x.online_won, cpuPlayed: x.cpu_played, cpuWon: x.cpu_won, popped: x.popped }
    : { onlinePlayed: 0, onlineWon: 0, cpuPlayed: 0, cpuWon: 0, popped: 0 };
  await db.query(`INSERT INTO player_xp (user_id, xp) SELECT $1, $2::int WHERE EXISTS (SELECT 1 FROM "user" WHERE id = $1) ON CONFLICT DO NOTHING`, [userId, catchUpXp(stats)]);
}

/**
 * Pay the Slime (and, with a confirmed email, the coins) for every level
 * reached and not paid yet. Safe to run any time, and twice at once.
 */
export async function settleLevels(db: Pool, userId: string): Promise<LevelInfo | null> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const r = await c.query<{ xp: number; slime_level: number; coin_level: number; verified: boolean }>(
      `SELECT x.xp, x.slime_level, x.coin_level, u."emailVerified" AS verified FROM player_xp x JOIN "user" u ON u.id = x.user_id WHERE x.user_id = $1 FOR UPDATE OF x`,
      [userId],
    );
    const row = r.rows[0];
    if (!row) {
      await c.query('ROLLBACK');
      return null;
    }
    const info = levelFor(row.xp);
    if (info.level > row.slime_level) {
      const slime = rewardsBetween(row.slime_level, info.level).slime;
      await c.query(
        `INSERT INTO wallet (user_id, slime) VALUES ($1, $2::int) ON CONFLICT (user_id) DO UPDATE SET slime = wallet.slime + $2::int`,
        [userId, slime],
      );
      await c.query('UPDATE player_xp SET slime_level = $2 WHERE user_id = $1', [userId, info.level]);
    }
    if (row.verified && info.level > row.coin_level) {
      const coins = rewardsBetween(row.coin_level, info.level).coins;
      if (coins > 0) await grantFreeCoins(c, userId, coins);
      await c.query('UPDATE player_xp SET coin_level = $2 WHERE user_id = $1', [userId, info.level]);
    }
    await c.query('COMMIT');
    return info;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

/**
 * Add a finished match's XP. Online matches are counted by the server, so
 * they always pay; matches against the CPU are reported by the game, so they
 * pay under CPU_XP_PER_DAY a day. Call before the match goes into the player's
 * stats, so a first match isn't counted twice (once as XP, once as catch-up).
 * Returns the XP actually given.
 */
export async function earnXp(db: Pool, r: MatchXp & { userId: string; xp?: 'online' | 'cpu' }): Promise<number> {
  await ensureRow(db, r.userId);
  // (An online match between nobody but one account and the CPU pays the CPU rate, as for Slime.)
  const rate = r.xp ?? r.mode;
  const want = xpFor({ ...r, mode: rate });
  const give = await addXp(db, r.userId, want, rate === 'cpu' ? 'cpu' : null);
  await settleLevels(db, r.userId);
  return give;
}

/** A daily challenge run's XP, once a day (today's UTC date only: an older day's run doesn't count). Returns the XP given. */
export async function earnChallengeXp(db: Pool, userId: string): Promise<number> {
  await ensureRow(db, userId);
  const r = await db.query(
    `UPDATE player_xp SET xp = xp + $2::int, challenge_xp_day = (now() AT TIME ZONE 'UTC')::date
      WHERE user_id = $1 AND (challenge_xp_day IS NULL OR challenge_xp_day < (now() AT TIME ZONE 'UTC')::date)`,
    [userId, CHALLENGE_XP],
  );
  if (!r.rowCount) return 0;
  await settleLevels(db, userId);
  return CHALLENGE_XP;
}

async function addXp(db: Pool, userId: string, want: number, cap: 'cpu' | null): Promise<number> {
  if (!cap) {
    const r = await db.query('UPDATE player_xp SET xp = xp + $2::int WHERE user_id = $1', [userId, want]);
    return r.rowCount ? want : 0;
  }
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const row = await c.query<{ today: boolean; used: number }>(
      `SELECT cpu_xp_day = (now() AT TIME ZONE 'UTC')::date AS today, cpu_xp_today AS used FROM player_xp WHERE user_id = $1 FOR UPDATE`,
      [userId],
    );
    if (!row.rows[0]) {
      await c.query('ROLLBACK');
      return 0;
    }
    const used = row.rows[0].today ? row.rows[0].used : 0;
    const give = Math.max(0, Math.min(want, CPU_XP_PER_DAY - used));
    await c.query(`UPDATE player_xp SET xp = xp + $2::int, cpu_xp_day = (now() AT TIME ZONE 'UTC')::date, cpu_xp_today = $3::int WHERE user_id = $1`, [userId, give, used + give]);
    await c.query('COMMIT');
    return give;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

/** A player's level, for others to see by their name (1 if they have none yet: nothing is created). */
export async function levelOf(db: Pool, userId: string): Promise<number> {
  const r = await db.query<{ xp: number }>('SELECT xp FROM player_xp WHERE user_id = $1', [userId]);
  return levelFor(r.rows[0]?.xp ?? 0).level;
}

/** What /api/me says about levels. */
export interface LevelStatus extends LevelInfo {
  /** Coins from levels already reached that wait for a confirmed email. */
  coinsWaiting?: number;
}

export async function levelStatus(db: Pool, userId: string): Promise<LevelStatus> {
  await ensureRow(db, userId);
  const info = (await settleLevels(db, userId)) ?? levelFor(0);
  const w = await db.query<{ coin_level: number }>('SELECT coin_level FROM player_xp WHERE user_id = $1', [userId]);
  const waiting = w.rows[0] ? rewardsBetween(w.rows[0].coin_level, info.level).coins : 0;
  return { ...info, ...(waiting > 0 ? { coinsWaiting: waiting } : {}) };
}

/** Levels reached since the player was last told: said once, for the pop-up. Null if nothing new. */
export interface LevelNews {
  from: number;
  to: number;
  slime: number;
  coins: number;
}

export async function levelNews(db: Pool, userId: string): Promise<LevelNews | null> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const r = await c.query<{ xp: number; told_level: number }>('SELECT xp, told_level FROM player_xp WHERE user_id = $1 FOR UPDATE', [userId]);
    const row = r.rows[0];
    const level = row ? levelFor(row.xp).level : 0;
    if (!row || level <= row.told_level) {
      await c.query('ROLLBACK');
      return null;
    }
    await c.query('UPDATE player_xp SET told_level = $2 WHERE user_id = $1', [userId, level]);
    await c.query('COMMIT');
    return { from: row.told_level, to: level, ...rewardsBetween(row.told_level, level) };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
