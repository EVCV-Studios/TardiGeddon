// Earn a look by sharing (docs/SHOP_REWORK.md §4, docs/ENGAGEMENT.md §18): two
// looks ever, each given once for tapping Share, on the match card or on the
// best shot. Looks only: no coins, no Slime, never sold. DOM-free, shared by
// the game (the Free stuff card, the end-of-match box) and the server.
//
// What is rewarded is the TAP on Share. We can't see a post, and the game
// never posts anything for the player: it opens the phone's or browser's own
// share sheet (or copies the message), and the player does the rest. Never a
// rating, review, like or follow (Apple's 3.2.2 and Google's rules).
//
// Who can earn one:
// - signed in: the server grants the look to the account (POST /api/share-reward);
// - once: owning the look is the record, so a second tap gives nothing;
// - adults only, as far as we can tell: in the phone apps not when the store's
//   age signal says the player is under 18 (or can't be told), see `shareRewardOffer`.
//   The server never sees the age signal (it stays on the phone, see
//   shop/ageSignals.ts), so this part is the app's job, like the coin shop's.

import type { AgeSignal } from './ageSignals';

export type ShareKind = 'card' | 'shot';

/** The look each kind of share earns (both are in PROMO_ITEMS, never in the shop). */
export const SHARE_REWARDS: Readonly<Record<ShareKind, string>> = Object.freeze({ card: 'hat:loudhailer', shot: 'aim:flashbulb' });

export const SHARE_KINDS: readonly ShareKind[] = ['card', 'shot'];

export function isShareKind(v: unknown): v is ShareKind {
  return v === 'card' || v === 'shot';
}

/** The look a kind of share earns. */
export function shareRewardItem(kind: ShareKind): string {
  return SHARE_REWARDS[kind];
}

/**
 * Whether the store's age signal lets this player be offered a share reward.
 * Stricter than the coin shop (shop/ageSignals.ts coinRules), because nobody
 * approves a reward like a parent approves a purchase: not offered when the
 * store says under 18, a parent hasn't approved this version, the store wants
 * the player's age confirmed first, or the answer failed (asked again when the
 * app comes back to the front). Not in the apps (the website): no signal, as
 * for coins, so only the 13+ confirmation at sign-up stands. "Not shared"
 * (a place the law doesn't ask, or a player who declined) is treated as the
 * coin shop does: allowed.
 */
export function ageAllowsShareReward(signal: AgeSignal | null): boolean {
  if (!signal) return true;
  switch (signal.status) {
    case 'verification_required':
    case 'error':
      return false;
    case 'not_shared':
      return true;
    case 'shared':
      if (signal.change === 'pending' || signal.change === 'declined') return false;
      return signal.upper === undefined || signal.upper >= 18;
  }
}

/** What to show for one kind of share: how to get it, got it, sign in first, or nothing at all (not offered). */
export type ShareRewardState = 'earn' | 'got' | 'signin' | 'none';

export function shareRewardState(kind: ShareKind, o: { signedIn: boolean; owned: readonly string[]; age: AgeSignal | null }): ShareRewardState {
  if (!ageAllowsShareReward(o.age)) return 'none';
  if (!o.signedIn) return 'signin';
  return o.owned.includes(SHARE_REWARDS[kind]) ? 'got' : 'earn';
}
