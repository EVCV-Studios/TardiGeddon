// What Try on keeps (docs/SHOP_REWORK.md §3, §3b), on the client:
// - the fitting room: looks being tried on in the Shop, in memory for this visit only;
// - the next online try: the one look marked to be worn in the next online match;
// - the wish list: on the account when signed in, else on this device;
// - spotted looks: seen on other players in online matches, on this device only.
// The rules are in src/shop/fitting.ts and src/shop/tryOn.ts.

import { account, ownedItems, saveWishes } from './session';
import { SPOTTED_MAX, addWish, dropWish, mergeSpotted, shopLooksOn, swapWish, takeOffLook, tryOnLook } from '../shop/fitting';
import { canTryOnline, cleanWishes } from '../shop/tryOn';
import { shopItem, type ShopItem } from '../shop/catalog';

// ---- The fitting room (memory: lost on reload is fine) ----

let fitting: string[] = [];

/** The looks being tried on, oldest first. */
export const fittingRoom = (): readonly string[] => fitting;

export function tryLook(id: string): void {
  fitting = tryOnLook(fitting, id);
}

export function takeOff(id: string): void {
  fitting = takeOffLook(fitting, id);
}

export function clearFitting(): void {
  fitting = [];
}

// ---- The next online try (memory) ----

let nextTry: string | null = null;

/** Mark one look to be worn in the next online match (null: none). Only one at a time. */
export function markOnlineTry(id: string | null): void {
  nextTry = id;
}

/** The look marked for the next online match, if it can still be tried: signed in, a try left, not owned. */
export function onlineTry(): ShopItem | null {
  const me = account().me;
  if (!nextTry || !me?.user || !me.tries || me.tries.left <= 0) return null;
  return canTryOnline(nextTry, ownedItems()) ? (shopItem(nextTry) ?? null) : null;
}

/** The online try is used when the match starts: forget the mark. */
export function onlineTryStarted(): void {
  nextTry = null;
}

// ---- The wish list ----

const WISH_KEY = 'tardigeddon.wishes';

function deviceWishes(): string[] {
  try {
    return cleanWishes(JSON.parse(localStorage.getItem(WISH_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

/** The wish list: the account's when signed in (and the server keeps one), else this device's. */
export function wishList(): string[] {
  const me = account().me;
  if (me?.user && me.wishes) return cleanWishes(me.wishes);
  return deviceWishes();
}

/** Looks on the list the player doesn't own yet. */
export const wishesToGet = (): string[] => wishList().filter((id) => !ownedItems().includes(id));

async function saveList(next: string[]): Promise<void> {
  const me = account().me;
  if (me?.user && me.wishes) {
    await saveWishes(next);
    return;
  }
  try {
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
  } catch {
    /* kept for this visit only */
  }
}

/** Put a look on the list, or take it off. Returns false when the list is full (the player picks one to swap out). */
export async function toggleWish(id: string): Promise<boolean> {
  const list = wishList();
  if (list.includes(id)) {
    await saveList(dropWish(list, id));
    return true;
  }
  const next = addWish(list, id);
  if (!next) return false;
  await saveList(next);
  return true;
}

/** Put a look on the list in place of one the player picked to swap out. */
export async function swapWishFor(out: string, id: string): Promise<void> {
  await saveList(swapWish(wishList(), out, id));
}

// ---- Spotted online (this device only) ----

const SPOTTED_KEY = 'tardigeddon.spotted';

function deviceSpotted(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(SPOTTED_KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!shopItem(x)).slice(0, SPOTTED_MAX) : [];
  } catch {
    return [];
  }
}

/** Looks seen on other players that the player doesn't own, newest first. */
export const spottedLooks = (): string[] => mergeSpotted(deviceSpotted(), [], ownedItems());

/** An online match started: keep the shop looks the other human players wear. */
export function noteSpotted(teams: readonly { cpu?: boolean }[], you: number): void {
  const seen = teams.flatMap((team, i) => (i === you || team.cpu ? [] : shopLooksOn(team)));
  if (!seen.length) return;
  try {
    localStorage.setItem(SPOTTED_KEY, JSON.stringify(mergeSpotted(deviceSpotted(), seen, ownedItems())));
  } catch {
    /* not kept: a nice-to-have */
  }
}
