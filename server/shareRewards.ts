// Earn a look by sharing (src/shop/shareRewards.ts): the server grants the
// look for the kind of share, once per account, as source `share`. Owning the
// look is the only record: no tap counters, no share contents, nothing about
// what or where the player shared. Safe to repeat: a second call gives nothing.

import type { Pool } from 'pg';
import { shareRewardItem, type ShareKind } from '../src/shop/shareRewards';

export interface ShareGrant {
  /** The look this kind of share earns. */
  item: string;
  /** True when this call gave it (false: the account already had it). */
  granted: boolean;
}

/** Give the account the look for this kind of share, if it doesn't have it yet. Null if there's no such account. */
export async function grantShareReward(db: Pool, userId: string, kind: ShareKind): Promise<ShareGrant | null> {
  const item = shareRewardItem(kind);
  const r = await db.query(
    `INSERT INTO inventory (user_id, item, source) SELECT $1, $2, 'share' WHERE EXISTS (SELECT 1 FROM "user" WHERE id = $1) ON CONFLICT DO NOTHING`,
    [userId, item],
  );
  if (r.rowCount) return { item, granted: true };
  const has = await db.query('SELECT 1 FROM inventory WHERE user_id = $1 AND item = $2', [userId, item]);
  return has.rowCount ? { item, granted: false } : null;
}
