// "Their style" (docs/SHOP_REWORK.md §3b): in an online room, tap a player to see each look their
// team wears, with its name. A look from the Shop opens on the Shop's item page, so seeing it on
// someone else leads straight to trying it on. Pull, not push: it's only ever there when you tap.

import { HATS } from '../render/hats';
import { SKINS } from '../render/skins';
import { AIM_STYLES, FX_STYLES } from '../render/cosmetics';
import { DANCES, GRAVES, PARTIES, POPS, SPLASHES } from '../render/finales';
import { FACES, OOPS_POSES } from '../render/faces';
import { CHUTES, ROPES, TAGS, TRAILS } from '../render/gear';
import { shopItem, type ItemKind, type ShopItem } from '../shop/catalog';
import { TEAM_LOOKS, lookOf } from '../shop/fitting';
import { ownedItems } from '../account/session';
import { kindArt, lookKindName, priceLabel } from './shop';
import type { LobbyTeam } from '../net/protocol';
import { t } from '../i18n/i18n';

/** The names of every look of a kind, free ones too (the same lists the shop and the team editor use). */
const NAMES: Partial<Record<ItemKind, readonly { id: string; name: string }[]>> = {
  hat: HATS,
  skin: SKINS,
  face: FACES,
  aim: AIM_STYLES,
  fx: FX_STYLES,
  trail: TRAILS,
  rope: ROPES,
  chute: CHUTES,
  tag: TAGS,
  splash: SPLASHES,
  dance: DANCES,
  party: PARTIES,
  oops: OOPS_POSES,
  pop: POPS,
  grave: GRAVES,
};

/** One of a team's looks: its name (as shown in the player's language) and, if the Shop sells it, the item. */
export function lookInfo(kind: ItemKind, ref: string): { name: string; item: ShopItem | undefined } {
  const item = shopItem(`${kind}:${ref}`);
  const named = NAMES[kind]?.find((l) => l.id === ref)?.name ?? item?.name ?? ref;
  return { name: t(named), item };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/**
 * Every look of this team: a tile each (the look on their tardigrade, its kind and name). Ones the
 * Shop sells are buttons that call `open` with the item's id; the free ones are just shown.
 */
export function theirStyle(team: LobbyTeam, open: (itemId: string) => void): HTMLElement {
  const owned = ownedItems();
  const dress = { color: team.color, hat: team.hat, skin: team.skin ?? 'classic', face: team.face ?? 'classic' };
  const grid = el('div', 'their-grid');
  for (const kind of TEAM_LOOKS) {
    const ref = lookOf(team, kind) ?? 'classic';
    const { name, item } = lookInfo(kind, ref);
    const tile = item ? el('button', 'their-look') : el('div', 'their-look free');
    const art = el('span', 'their-look-art');
    art.innerHTML = kindArt(kind, ref, dress);
    tile.append(art, el('span', 'their-look-kind', lookKindName(kind)), el('b', 'their-look-name', name));
    if (item) {
      const mine = owned.includes(item.id);
      tile.append(el('span', mine ? 'shop-owned' : 'shop-price their-look-price', mine ? t('Owned ✓') : priceLabel(item)));
      tile.setAttribute('aria-label', mine ? t('{name}, owned', { name }) : `${name}, ${priceLabel(item)}`);
      (tile as HTMLButtonElement).onclick = () => open(item.id);
    }
    grid.append(tile);
  }
  return grid;
}
