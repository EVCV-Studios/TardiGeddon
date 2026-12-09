// The fitting room, the wish list and spotted looks: the rules behind Try on
// (docs/SHOP_REWORK.md §3 and §3b). Plain data, no DOM, no sim, no Pixi: the Shop,
// the lobby and the tests all use it.

import { BUNDLES, bundlePrice, canBuy, shopItem, type Bundle, type ItemKind, type ShopItem } from './catalog';
import { WISH_MAX } from './tryOn';

// ---- The fitting room ----

/** Looks the fitting room doesn't take: weapons (Slime, and gameplay) and emotes (not part of a team's look). */
const NOT_FITTED: readonly ItemKind[] = ['weapon', 'emote'];

/** Can this look go in the fitting room? */
export const canFit = (item: ShopItem | undefined): item is ShopItem => !!item && !NOT_FITTED.includes(item.kind);

/** The kinds that dress the tardigrade in the picture. */
export type Dressing = 'hat' | 'skin' | 'face';
export const DRESSING: readonly Dressing[] = ['hat', 'skin', 'face'];

/** Try a look on: it takes the place of the look of its kind that was already there (one hat at a time). */
export function tryOnLook(fitting: readonly string[], id: string): string[] {
  const item = shopItem(id);
  if (!canFit(item)) return [...fitting];
  return [...fitting.filter((x) => x !== id && shopItem(x)?.kind !== item.kind), id];
}

/** Take a look off again. */
export const takeOffLook = (fitting: readonly string[], id: string): string[] => fitting.filter((x) => x !== id);

/** What's in the fitting room that the player doesn't own yet (what they'd pay for). */
export function fitted(fitting: readonly string[], owned: readonly string[]): ShopItem[] {
  return fitting.filter((id) => !owned.includes(id)).map(shopItem).filter(canFit);
}

/** The hat, skin and face to dress the picture in, from what's in the fitting room. */
export function fittingWorn(fitting: readonly string[]): Partial<Record<Dressing, string>> {
  const out: Partial<Record<Dressing, string>> = {};
  for (const id of fitting) {
    const item = shopItem(id);
    if (item && (DRESSING as readonly string[]).includes(item.kind)) out[item.kind as Dressing] = item.ref;
  }
  return out;
}

export interface Total {
  coins: number;
  slime: number;
}

/** The price of these looks: coins and Slime added up separately (a look costs one or the other). */
export function total(items: readonly ShopItem[]): Total {
  return {
    coins: items.reduce((sum, i) => sum + (i.coins ?? 0), 0),
    slime: items.reduce((sum, i) => sum + (i.slime ?? 0), 0),
  };
}

export interface UnlockCheck {
  /** Everything can be bought now. */
  ok: boolean;
  /** Looks that can't be bought yet (a gold hat before its plain one). */
  blocked: ShopItem[];
  /** How many more coins and Slime it takes. */
  needCoins: number;
  needSlime: number;
}

/** Can the player buy all of these with this wallet? */
export function unlockCheck(items: readonly ShopItem[], owned: readonly string[], wallet: { coins: number; slime: number }): UnlockCheck {
  const blocked = items.filter((i) => !canBuy(i, owned));
  const sum = total(items);
  const needCoins = Math.max(0, sum.coins - wallet.coins);
  const needSlime = Math.max(0, sum.slime - wallet.slime);
  return { ok: blocked.length === 0 && needCoins === 0 && needSlime === 0, blocked, needCoins, needSlime };
}

export interface SetDeal {
  bundle: Bundle;
  /** What the set costs this player (bundlePrice: they only pay for the rest of it). */
  price: number;
  /** How much less that is than buying the tried looks one by one. */
  saves: number;
}

/**
 * A set that has every look in the fitting room and costs less than buying them
 * one by one (the cheapest, if several do). Coin looks only: sets are sold in coins.
 */
export function cheaperSet(items: readonly ShopItem[], owned: readonly string[]): SetDeal | null {
  if (items.length === 0 || items.some((i) => i.coins === undefined)) return null;
  const alone = total(items).coins;
  let best: SetDeal | null = null;
  for (const bundle of BUNDLES) {
    if (!items.every((i) => bundle.items.includes(i.id))) continue;
    const price = bundlePrice(bundle, owned);
    if (price <= 0 || price >= alone) continue;
    if (!best || price < best.price) best = { bundle, price, saves: alone - price };
  }
  return best;
}

/** Looks in the fitting room that practice can't show (the practice tardigrade can't be hurt, so it never pops or leaves a grave). */
export const NOT_IN_PRACTICE: readonly ItemKind[] = ['grave', 'oops', 'pop'];

// ---- The wish list ----

/** Add a look to the wish list; null when the list is already full (the player picks one to swap out). */
export function addWish(list: readonly string[], id: string): string[] | null {
  if (list.includes(id)) return [...list];
  if (list.length >= WISH_MAX) return null;
  return [...list, id];
}

/** Put `id` on the list in place of `out`. */
export const swapWish = (list: readonly string[], out: string, id: string): string[] => [...list.filter((x) => x !== out && x !== id), id].slice(-WISH_MAX);

export const dropWish = (list: readonly string[], id: string): string[] => list.filter((x) => x !== id);

/**
 * The one wish the Today card shows: the Slime look closest to done (docs/ENGAGEMENT.md §11:
 * Slime is earned, so it's fine to talk about it; a coin look never shows outside the Shop).
 * `toGo` is 0 for a look the player can already unlock.
 */
export function closestSlimeWish(wishes: readonly string[], owned: readonly string[], slime: number): { item: ShopItem; toGo: number } | null {
  let best: { item: ShopItem; toGo: number } | null = null;
  for (const id of wishes) {
    const item = shopItem(id);
    if (!item || item.slime === undefined || owned.includes(id)) continue;
    const toGo = Math.max(0, item.slime - slime);
    if (!best || toGo < best.toGo) best = { item, toGo };
  }
  return best;
}

// ---- Looks seen on other players ----

/** The most looks "Spotted online" keeps. */
export const SPOTTED_MAX = 12;

/** The kinds of look in a team (the 15 in LobbyTeam), in the order "Their style" lists them. */
export const TEAM_LOOKS: readonly ItemKind[] = ['hat', 'skin', 'face', 'aim', 'fx', 'trail', 'rope', 'chute', 'tag', 'splash', 'dance', 'party', 'oops', 'pop', 'grave'];

/** What a team wears of one kind (its look id, e.g. 'crown'), or null if it's the free one. */
export function lookOf(team: object, kind: ItemKind): string | null {
  const v = (team as Record<string, unknown>)[kind];
  return typeof v === 'string' && v ? v : null;
}

/** Shop looks a team wears: the ids of its paid looks (what could be tried on), in "Their style" order. */
export function shopLooksOn(team: object): string[] {
  const out: string[] = [];
  for (const kind of TEAM_LOOKS) {
    const ref = lookOf(team, kind);
    const item = ref ? shopItem(`${kind}:${ref}`) : undefined;
    if (item && canFit(item)) out.push(item.id);
  }
  return out;
}

/** The seen-online list after a match: the new looks first, then what was there, without repeats or what the player owns, at most SPOTTED_MAX. */
export function mergeSpotted(old: readonly string[], seen: readonly string[], owned: readonly string[]): string[] {
  const out: string[] = [];
  for (const id of [...seen, ...old]) {
    if (out.includes(id) || owned.includes(id) || !shopItem(id)) continue;
    out.push(id);
    if (out.length >= SPOTTED_MAX) break;
  }
  return out;
}
