// Try on, online tries and the wish list (docs/SHOP_REWORK.md §3). Plain data and
// rules shared by the game and the server: no DOM, no sim, no Pixi.

import { shopItem, type ItemKind } from './catalog';

/** Online tries a signed-in player gets, ever (one look worn for one online match each). */
export const ONLINE_TRIES = 3;

/** Looks on the wish list, at most. */
export const WISH_MAX = 3;

/**
 * Looks other players see in an online match, so an online try makes sense.
 * Arenas, music, sounds and HUD themes are only seen by you (practice covers them);
 * weapons are never tried (they're Slime, and that's gameplay); emotes aren't a team look.
 */
export const ONLINE_TRY_KINDS: readonly ItemKind[] = ['hat', 'skin', 'face', 'aim', 'fx', 'trail', 'rope', 'chute', 'tag', 'splash', 'dance', 'party', 'oops', 'pop', 'grave'];

/** The team field (LobbyTeam) each online-try kind is worn in: the same name as the kind. */
export type TryKind = (typeof ONLINE_TRY_KINDS)[number];

/** Can this look be tried online by a player who owns `owned`? (A shop look of a seen kind, not owned yet.) */
export function canTryOnline(itemId: string, owned: readonly string[]): boolean {
  const item = shopItem(itemId);
  return !!item && ONLINE_TRY_KINDS.includes(item.kind) && !owned.includes(item.id);
}

/** Can this look go on the wish list? (Any shop look or weapon you don't own yet.) */
export function canWish(itemId: string, owned: readonly string[]): boolean {
  const item = shopItem(itemId);
  return !!item && !owned.includes(item.id);
}

/** A wish list from untrusted input: known items, no repeats, at most WISH_MAX. */
export function cleanWishes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || out.includes(id) || !shopItem(id)) continue;
    out.push(id);
    if (out.length >= WISH_MAX) break;
  }
  return out;
}

/** Does this team (a lobby team's looks, by kind) wear the look `itemId` right now? */
export function wearsLook(team: unknown, itemId: string): boolean {
  const item = shopItem(itemId);
  if (!item || !team || typeof team !== 'object') return false;
  return (team as Record<string, unknown>)[item.kind] === item.ref;
}

/**
 * The look an online player may wear as a try, from what their game sent: only for a signed-in
 * player with a try left, and only a shop look of a kind others see that they don't own yet.
 * Anything else is no try (the look falls back to the default, as for any look they don't own).
 */
export function triedLook(raw: unknown, signedIn: boolean, triesLeft: number | undefined, owned: readonly string[]): string | undefined {
  return typeof raw === 'string' && signedIn && (triesLeft ?? 0) > 0 && canTryOnline(raw, owned) ? raw : undefined;
}
