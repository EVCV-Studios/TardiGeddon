// The Shop page of the menu hub: a home (a featured showcase, the groups of looks and a few
// shelves), a list for one group, and a page for one look, where it's unlocked (no pop-ups).
// Phones and big screens share these pages (docs/SHOP_REWORK.md §2); the layout is the CSS's:
// the phone menu's tap-through, or `.page-shop-desk` on bigger screens. Coins are bought in packs
// (the only thing paid for with money) and spent on looks; Slime is earned by playing and
// unlocks weapons and some looks.

import { mascotSvg, oopsSvg } from './mascot';
import { aimSvg, arenaSvg, danceSvg, fxSvg, chuteSvg, graveSvg, musicSvg, partySvg, popSvg, ropeSvg, soundSvg, emoteArt, hudSvg, splashArt, tagSvg, trailSvg } from './cosmeticArt';
import { SURPRISE_ARENA } from '../render/arenas';
import { previewMusic, previewingMusic } from '../audio/music';
import { demoSoundPack } from '../audio/sfx';
import { unlockAudio } from '../audio/mixer';
import { coinIcon, packArt } from './coinArt';
import { giftName, giftsTab, newGiftsState, openGiftDialog, type GiftsState } from './gifts';
import { loadProfiles, saveProfiles, updateProfile } from './teams';
import { legalLink, withNodes } from './account';
import { WEAPONS } from '../sim/weapons';
import { BUNDLES, COIN_PACKS, SHOP_ITEMS, SUPPORTER_PACKS, SUPPORTER_SALE, canBuy, giftable, bundlePrice, bundleValue, shopItem, promoItem, coinValue, formatNumber, formatPrice, packTotal, pencePerCoin, type Bundle, type CoinPack, type ItemKind, type ShopItem, type SupporterPack } from '../shop/catalog';
import { isNativeApp } from '../native';
import { appStoreName, storePrices } from '../shop/storeBilling';
import { ageSignal, coinRules, onAgeSignalStale, type AgeSignal } from '../shop/ageSignals';
import { apiBase, buyCoins, buyCoinsInApp, restoreAppStorePurchases, chooseArena, chooseMusic, chooseSounds, chooseHud, chosenArena, chosenHud, chosenMusic, chosenSounds, managePurchases, unlock, wearFace, wearHat, wearSkin, type MeResponse } from '../account/session';
import { clearFitting, fittingRoom, markOnlineTry, onlineTry, spottedLooks, swapWishFor, takeOff, toggleWish, tryLook, wishList, wishesToGet } from '../account/tryOn';
import { NOT_IN_PRACTICE, canFit, cheaperSet, fitted, fittingWorn, total, unlockCheck } from '../shop/fitting';
import { ONLINE_TRIES, canTryOnline } from '../shop/tryOn';
import type { TeamProfile } from './teams';
import type { HubContext } from './hub';
import { lang, t } from '../i18n/i18n';
import { tk } from '../i18n/tk';
import { usage } from '../usage/usage';
import { showRewardPop } from './rewardPop';
import { phoneMenu } from './textSize';
import { freeStuff } from './freeStuff';

type Category = 'all' | 'hat' | 'skin' | 'face' | 'aim' | 'fx' | 'dance' | 'grave' | 'oops' | 'party' | 'pop' | 'chute' | 'rope' | 'trail' | 'tag' | 'splash' | 'emote' | 'hud' | 'arena' | 'music' | 'sound' | 'bundle' | 'weapon' | 'gift' | 'free' | 'coins';
type Kind = ShopItem['kind'];

/**
 * The Shop is a tap-through on every screen: a home page (group tiles and shelves), a list
 * for one group (or bundles, gifts, coins, Free stuff), and a page for one item.
 */
type PhoneView = 'home' | 'list' | 'item';
type GroupId = 'tardi' | 'shots' | 'show' | 'world' | 'weapons';
/** The phone list's price filter. */
type Money = 'any' | 'afford' | 'coins' | 'slime';

const GROUPS: { id: GroupId; label: string; kinds: Kind[] }[] = [
  { id: 'tardi', label: tk('🐻 Your tardi'), kinds: ['hat', 'skin', 'face'] },
  { id: 'shots', label: tk('🎯 Your shots'), kinds: ['aim', 'fx', 'trail', 'rope', 'chute'] },
  { id: 'show', label: tk('🎉 Show off'), kinds: ['emote', 'dance', 'party', 'splash', 'tag', 'oops', 'pop', 'grave'] },
  { id: 'world', label: tk('🏞️ Your world'), kinds: ['arena', 'music', 'sound', 'hud'] },
  { id: 'weapons', label: tk('💥 Weapons'), kinds: ['weapon'] },
];

export interface ShopState {
  category: Category;
  /** Which page of the Shop (see PhoneView)... */
  view: PhoneView;
  /** ...the group the list shows (null: bundles, gifts, coins or Free stuff, from `category`)... */
  group: GroupId | null;
  /** ...where the item page was opened from, for Back... */
  from: 'home' | 'list';
  /** ...and the list's filters. */
  notOwned: boolean;
  money: Money;
  /** Which of today's featured looks the home's showcase shows (null: the first that moves, else the first). */
  pick: number | null;
  /** Item shown on the preview stage... */
  preview: ShopItem | null;
  /** ...or a bundle. */
  bundle: Bundle | null;
  /** Where the catalogue was scrolled to, on which tab (or phone page). */
  scroll: { key: string; top: number };
  gifts: GiftsState;
  /** The look the player wants to wish for while the list is full: they pick which wish makes way (an item id). */
  swap: string | null;
  /** Opened from an online room ("Their style"): Back goes back to the room, and leaving the Shop leaves it. */
  room: { back: () => void; leave: () => void } | null;
}

export const newShopState = (): ShopState => ({
  category: 'all',
  view: 'home',
  group: null,
  from: 'home',
  notOwned: true,
  money: 'any',
  pick: null,
  preview: null,
  bundle: null,
  scroll: { key: 'all', top: 0 },
  gifts: newGiftsState(),
  swap: null,
  room: null,
});

/** Open a look on the Shop's item page from an online room's "Their style" (Back returns to the room). */
export function showLook(state: ShopState, id: string, room: NonNullable<ShopState['room']>): void {
  const item = shopItem(id);
  if (!item) return;
  state.category = item.kind;
  state.group = GROUPS.find((g) => g.kinds.includes(item.kind))?.id ?? null;
  openItem(state, item);
  state.room = room;
}

/** Open a tab of the Shop: on phones, its list page. */
export function showCategory(state: ShopState, c: Category): void {
  state.category = c;
  state.group = GROUPS.find((g) => g.kinds.includes(c as Kind))?.id ?? null;
  state.view = 'list';
  state.preview = null;
  state.bundle = null;
}

/** The Shop's home: what the Shop tab opens, whatever page you left it on (a visit from an online room stays where it is). */
export function shopHome(state: ShopState): void {
  if (state.room) return;
  state.view = 'home';
  state.category = 'all';
  state.group = null;
  state.preview = null;
  state.bundle = null;
}

/** The coin packs (from any "Get coins" button). */
export const showCoins = (state: ShopState): void => showCategory(state, 'coins');

/** Show an item on its own page. */
function openItem(state: ShopState, item: ShopItem | null, bundle: Bundle | null = null): void {
  if (state.view !== 'item') state.from = state.view === 'list' ? 'list' : 'home';
  state.preview = item;
  state.bundle = bundle;
  state.view = 'item';
}

/** Back (the button, Escape, the phone's back key) inside the Shop: item → list → home. False when already home (leave the Shop). */
export function shopBack(state: ShopState): boolean {
  if (state.view === 'item') {
    if (state.room) {
      const room = state.room;
      state.room = null;
      room.back();
      return true;
    }
    state.view = state.from;
    state.preview = null;
    state.bundle = null;
    return true;
  }
  if (state.view === 'list') {
    state.view = 'home';
    return true;
  }
  return false;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** "🪙 200" or "🟢 300". Where coins are shown, so is their value in pounds (coinValue). */
export function priceLabel(item: ShopItem): string {
  return item.coins !== undefined ? `🪙 ${formatNumber(item.coins)}` : `🟢 ${formatNumber(item.slime ?? 0)}`;
}

/**
 * How the tardigrade in a picture is dressed. By default as the player's own team is
 * (colour, hat, skin, face); the fitting room and "Their style" say otherwise.
 */
export interface Dress {
  color?: number;
  hat?: string;
  skin?: string;
  face?: string;
}

/** The picture for a look (a kind and its id): a tardi wearing it, the marker, the blast, the trail... itself, or the weapon's icon. */
export function kindArt(kind: ItemKind, ref: string, as: Dress = {}): string {
  const team = loadProfiles()[0];
  const color = as.color ?? team.color;
  const hat = as.hat ?? wearHat(team.hat);
  const skin = as.skin ?? wearSkin(team.skin);
  const face = as.face ?? wearFace(team.face);
  if (kind === 'hat') return mascotSvg(color, ref, skin, face);
  if (kind === 'skin') return mascotSvg(color, hat, ref, face);
  if (kind === 'aim') return aimSvg(ref, color);
  if (kind === 'fx') return fxSvg(ref);
  if (kind === 'dance') return danceSvg(ref, color, hat, skin);
  if (kind === 'grave') return graveSvg(ref, color);
  if (kind === 'face') return mascotSvg(color, hat, skin, ref);
  if (kind === 'oops') return oopsSvg(color, hat, skin, ref);
  if (kind === 'party') return partySvg(ref, color, hat, skin, face);
  if (kind === 'pop') return popSvg(ref, color);
  if (kind === 'chute') return chuteSvg(ref, color, hat, skin, face);
  if (kind === 'rope') return ropeSvg(ref, color, hat, skin, face);
  if (kind === 'trail') return trailSvg(ref, color);
  if (kind === 'splash') return splashArt(ref, color);
  if (kind === 'emote') return emoteArt(ref);
  if (kind === 'tag') return tagSvg(ref, color, hat, skin, face);
  if (kind === 'arena') return arenaSvg(ref);
  if (kind === 'music') return musicSvg(ref);
  if (kind === 'sound') return soundSvg(ref);
  if (kind === 'hud') return hudSvg(ref);
  return `<span class="shop-weapon-icon">${WEAPONS[ref]?.icon ?? '💥'}</span>`;
}

/** The picture for an item: your team's tardi wearing it (or what it is), or the weapon's icon. No item: your tardi as dressed. */
export function itemArt(item: ShopItem | null, as: Dress = {}): string {
  if (item) return kindArt(item.kind, item.ref, as);
  const team = loadProfiles()[0];
  return mascotSvg(as.color ?? team.color, as.hat ?? wearHat(team.hat), as.skin ?? wearSkin(team.skin), as.face ?? wearFace(team.face));
}

/**
 * What a list card zooms on. A hat or a face is a part of the tardi, and the whole tardi is too small
 * on a card to see it: those crop to the head (an SVG viewBox on the mascot's 80 x 60 picture). A skin
 * is the whole tardi; an aim, a trail or an effect is its own picture and fills the box.
 */
const CARD_CROP: Partial<Record<ItemKind, string>> = { hat: '-17 -42 54 36', face: '-4 -19 42 28' };

function cardArt(item: ShopItem): string {
  const crop = CARD_CROP[item.kind];
  if (!crop) return itemArt(item);
  // A face is looked at on its own: no hat over it.
  const svg = itemArt(item, item.kind === 'face' ? { hat: 'none' } : {});
  return svg.replace('viewBox="-40 -40 80 60"', `viewBox="${crop}"`);
}

/** Looks that move: their picture plays on the item page (style.css, `.moving`), as the look does in a match. */
const MOVING: readonly ItemKind[] = ['dance', 'party', 'pop', 'trail', 'oops', 'rope', 'chute'];

const CATEGORIES: [Category, string][] = [
  ['all', tk('All')],
  ['hat', tk('🎩 Hats')],
  ['skin', tk('🎨 Skins')],
  ['face', tk('😀 Faces')],
  ['aim', tk('🎯 Aim')],
  ['fx', tk('✨ Effects')],
  ['chute', tk('🪂 Parachutes')],
  ['rope', tk('🪢 Ropes')],
  ['trail', tk('☄️ Shot trails')],
  ['tag', tk('🏷️ Name tags')],
  ['splash', tk('🏅 Medal frames')],
  ['emote', tk('👋 Emotes')],
  ['dance', tk('💃 Dances')],
  ['party', tk('🎉 Confetti')],
  ['grave', tk('🪦 Gravestones')],
  ['oops', tk('🙈 Own goals')],
  ['pop', tk('💨 Pops')],
  ['arena', tk('🏞️ Arenas')],
  ['music', tk('🎵 Music')],
  ['sound', tk('🔊 Sounds')],
  ['hud', tk('🎛️ HUD themes')],
  ['bundle', tk('🎁 Bundles')],
  ['weapon', tk('💥 Weapons')],
  ['gift', tk('🎀 Gifts')],
  ['free', tk('🎁 Free stuff')],
  ['coins', tk('🪙 Get coins')],
];

/** Rarity labels (shown with t()). */
const RARITY: Record<ShopItem['rarity'], string> = { common: tk('common'), rare: tk('rare'), epic: tk('epic'), legendary: tk('legendary') };
const rarityLabel = (item: ShopItem): string => t(RARITY[item.rarity] ?? item.rarity);

const affordable = (item: ShopItem, me: MeResponse) =>
  item.coins !== undefined ? me.wallet.coins >= item.coins : me.wallet.slime >= (item.slime ?? 0);

export function renderShop(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const page = el('div', 'page page-shop ' + (phoneMenu() ? 'page-shop-phone' : 'page-shop-desk'));
  if (state.view === 'item' && (state.preview || state.bundle)) page.append(itemPage(me, ctx, state));
  else if (state.view === 'list') page.append(listPage(me, ctx, state));
  else {
    state.view = 'home';
    page.append(homePage(me, ctx, state));
  }
  return page;
}

/**
 * The preview stage: the picked item on your own tardi (wearing what's in the fitting room), what you
 * can do with it, and the fitting room.
 */
function stage(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const box = stageFor(me, ctx, state);
  if (state.bundle) return box;
  if (state.swap && state.swap !== state.preview?.id) state.swap = null;
  // The swap choice and the fitting room go beside the words (phones) or under them.
  if (state.swap) box.append(wishSwap(ctx, state));
  if (fittingRoom().length) box.append(fittingBox(me, ctx, state));
  return box;
}

function stageFor(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  if (state.bundle) return bundleStage(state.bundle, me, ctx, state);
  const item = state.preview;
  const box = el('div', 'shop-stage');
  const art = el('div', 'shop-stage-art' + (item && MOVING.includes(item.kind) ? ' moving' : ''));
  art.innerHTML = itemArt(item, fittingWorn(fittingRoom()));
  if (item) box.dataset.rarity = item.rarity;
  box.append(art);
  const info = el('div', 'shop-stage-info');
  box.append(info);
  if (!item) return box;
  info.append(el('span', `rarity rarity-${item.rarity}`, rarityLabel(item)), el('b', '', t(item.name)), el('span', '', t(item.blurb)));
  // An online try used it before: said once on its page, never on a results screen.
  if (me.tries?.used.includes(item.id)) info.append(el('span', 'shop-tried', t('You tried this')));

  const action = el('div', 'shop-stage-action');
  info.append(action);
  const owned = me.owned.includes(item.id);
  const extras = el('div', 'shop-stage-extras');
  // (With looks in the fitting room, practice is down there, with them.)
  if (!owned && canFit(item)) extras.append(tryOnButton(item, ctx), ...(fittingRoom().length ? [] : [practiceButton(item, ctx)]));
  if (!owned) extras.append(wishButton(item, ctx, state));
  if (item.kind === 'music' || item.kind === 'sound') extras.append(listenButton(item, ctx));
  if (me.user && giftable(item.id)) extras.append(giftButton(me, ctx, state, item.id, itemArt(item)));
  if (extras.childElementCount) info.append(extras);
  if (!owned && me.user && me.tries && me.tries.left > 0 && canTryOnline(item.id, me.owned) && apiBase()) info.append(onlineTryBox(item, me, ctx));
  if (owned) {
    action.append(el('span', 'shop-owned', t('Owned ✓')));
    if (item.kind === 'arena') {
      // Not part of a team: it's the world this player sees, in every match.
      const using = chosenArena() === item.ref;
      const use = el('button', 'hud-btn', using ? t('Using ✓') : t('Use in my games'));
      use.disabled = using;
      use.onclick = () => {
        chooseArena(item.ref);
        ctx.rerender();
      };
      action.append(use);
      if (using) {
        const back = el('button', 'hud-btn', t('Back to Surprise me'));
        back.onclick = () => {
          chooseArena(SURPRISE_ARENA);
          ctx.rerender();
        };
        action.append(back);
      }
      action.append(el('span', 'shop-note', t('Only you see your arena.')));
    } else if (item.kind === 'music' || item.kind === 'sound' || item.kind === 'hud') {
      // Like arenas: what this player hears (or their own buttons), in every match.
      const [chosen, choose, back, note] =
        item.kind === 'music'
          ? [chosenMusic, chooseMusic, t('Back to the standard music'), t('Only you hear your match music.')]
          : item.kind === 'hud'
            ? [chosenHud, chooseHud, t('Back to the standard buttons'), t('Only you see your buttons.')]
            : [chosenSounds, chooseSounds, t('Back to the standard sounds'), t('Only you hear your sound pack.')];
      const using = chosen() === item.ref;
      const use = el('button', 'hud-btn', using ? t('Using ✓') : t('Use in my games'));
      use.disabled = using;
      use.onclick = () => {
        choose(item.ref);
        ctx.rerender();
      };
      action.append(use);
      if (using) {
        const b = el('button', 'hud-btn', back);
        b.onclick = () => {
          choose('classic');
          ctx.rerender();
        };
        action.append(b);
      }
      action.append(el('span', 'shop-note', note));
    } else if (item.kind === 'emote') {
      action.append(el('span', 'shop-note', t('Yours in every match: tap 😀 at the top of the screen.')));
    } else if (item.kind !== 'weapon') {
      const team = loadProfiles()[0];
      const wearing = team[item.kind] === item.ref;
      const worn = item.kind === 'hat' || item.kind === 'skin';
      const label = worn
        ? wearing ? t('Wearing ✓') : t('Wear on {team}', { team: team.name })
        : wearing ? t('Using ✓') : t('Use on {team}', { team: team.name });
      const wear = el('button', 'hud-btn', label);
      wear.disabled = wearing;
      wear.onclick = () => {
        saveProfiles(updateProfile(loadProfiles(), 0, { ...team, [item.kind]: item.ref }));
        ctx.rerender();
      };
      action.append(wear);
    }
    return box;
  }
  if (!me.user) {
    const b = el('button', 'big-btn', t('Sign in to unlock'));
    b.onclick = () => ctx.go('account');
    action.append(el('span', 'shop-price', priceLabel(item)), b);
    return box;
  }
  if (!canBuy(item, me.owned)) {
    // A gold version: an upgrade for someone who has the plain one.
    const base = shopItem(item.requires ?? '');
    action.append(el('span', 'shop-short', t('{price} · get the {name} first', { price: priceLabel(item), name: base ? t(base.name) : '' })));
    if (base) {
      const go = el('button', 'hud-btn', t('Show me'));
      go.onclick = () => {
        openItem(state, base);
        ctx.rerender();
      };
      action.append(go);
    }
    return box;
  }
  if (!affordable(item, me)) {
    if (item.coins !== undefined) {
      action.append(el('span', 'shop-short', t('{price} · you need {n} more coins', { price: priceLabel(item), n: formatNumber(item.coins - me.wallet.coins) })));
      if (me.shop) {
        const get = el('button', 'big-btn', t('Get coins'));
        get.onclick = () => {
          usage('coinstap', { from: 'item' });
          showCoins(state);
          ctx.rerender();
        };
        action.append(get);
      }
    } else {
      action.append(el('span', 'shop-short', t('{price} · {n} more Slime to go: keep playing!', { price: priceLabel(item), n: formatNumber((item.slime ?? 0) - me.wallet.slime) })));
    }
    return box;
  }
  const b = el('button', 'big-btn', t('Unlock for {price}', { price: priceLabel(item) }));
  b.title =
    item.coins !== undefined
      ? t('{n} coins ({value})', { n: formatNumber(item.coins), value: coinValue(item.coins) })
      : t('{n} Slime', { n: formatNumber(item.slime ?? 0) });
  b.disabled = ctx.busy;
  b.onclick = () => ctx.run(() => unlock(item.id));
  action.append(b);
  return box;
}

/** Try a track or a sound pack before buying it. */
function listenButton(item: ShopItem, ctx: HubContext): HTMLElement {
  if (item.kind === 'sound') {
    const b = el('button', 'hud-btn shop-listen', t('▶ Hear it'));
    b.onclick = () => {
      unlockAudio();
      demoSoundPack(item.ref);
    };
    return b;
  }
  const playing = previewingMusic() === item.ref;
  const b = el('button', 'hud-btn shop-listen', playing ? t('■ Stop') : t('▶ Listen'));
  b.setAttribute('aria-pressed', String(playing));
  b.onclick = () => {
    unlockAudio();
    previewMusic(playing ? null : item.ref);
    ctx.rerender();
  };
  return b;
}

// ---- Try on: the fitting room, practice, online tries and the wish list (docs/SHOP_REWORK.md §3) ----

/** "🪙 1,200", "🟢 300", or both. */
function totalLabel(sum: { coins: number; slime: number }): string {
  const parts: string[] = [];
  if (sum.coins) parts.push(`🪙 ${formatNumber(sum.coins)}`);
  if (sum.slime) parts.push(`🟢 ${formatNumber(sum.slime)}`);
  return parts.join(' + ') || '🪙 0';
}

/** Put the look on your tardi on top of what's worn (and what's already in the fitting room), or take it off again. */
function tryOnButton(item: ShopItem, ctx: HubContext): HTMLElement {
  const on = fittingRoom().includes(item.id);
  const b = el('button', 'hud-btn shop-tryon' + (on ? ' on' : ''), on ? t('Take off') : t('👗 Try on'));
  b.setAttribute('aria-pressed', String(on));
  b.onclick = () => {
    if (on) takeOff(item.id);
    else tryLook(item.id);
    ctx.rerender();
  };
  return b;
}

/** A practice match wearing this look (and anything else in the fitting room): as often as you like, never saved. */
function practiceButton(item: ShopItem | null, ctx: HubContext): HTMLElement {
  const b = el('button', 'hud-btn shop-practice', t('🎮 Try in practice'));
  b.disabled = ctx.busy;
  b.onclick = () => {
    if (item) tryLook(item.id);
    ctx.practice([...fittingRoom()]);
  };
  return b;
}

/** ♡ Wish: pin the look to the wish list (up to three). A full list asks which wish makes way. */
function wishButton(item: ShopItem, ctx: HubContext, state: ShopState): HTMLElement {
  const on = wishList().includes(item.id);
  const b = el('button', 'hud-btn shop-wish' + (on ? ' on' : ''), on ? t('♥ On your wish list') : t('♡ Wish'));
  b.setAttribute('aria-pressed', String(on));
  b.disabled = ctx.busy;
  b.onclick = () =>
    ctx.run(async () => {
      state.swap = (await toggleWish(item.id)) ? null : item.id;
    });
  return b;
}

/** The wish list is full: pick the wish that makes way for the new one (on the page, not a pop-up). */
function wishSwap(ctx: HubContext, state: ShopState): HTMLElement {
  const item = state.preview!;
  const box = el('div', 'wish-swap');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', t('Wish list'));
  box.append(el('p', '', t('Your wish list is full. Which one should make way for {name}?', { name: t(item.name) })));
  const row = el('div', 'wish-swap-row');
  for (const id of wishList()) {
    const wish = shopItem(id);
    if (!wish) continue;
    const b = el('button', 'hud-btn wish-swap-btn');
    const art = el('span', 'wish-swap-art');
    art.innerHTML = itemArt(wish);
    b.append(art, el('span', '', t(wish.name)));
    b.disabled = ctx.busy;
    b.onclick = () =>
      ctx.run(async () => {
        await swapWishFor(id, item.id);
        state.swap = null;
      });
    row.append(b);
  }
  const cancel = el('button', 'hud-btn', t('Cancel'));
  cancel.onclick = () => {
    state.swap = null;
    ctx.rerender();
  };
  row.append(cancel);
  box.append(row);
  return box;
}

/** Wear this look in your next online match (one of a few tries, ever): marked here, sent when you go online. */
function onlineTryBox(item: ShopItem, me: MeResponse, ctx: HubContext): HTMLElement {
  const box = el('div', 'shop-online-try');
  const marked = onlineTry()?.id === item.id;
  const b = el('button', 'hud-btn shop-online-btn' + (marked ? ' on' : ''), marked ? t('✓ Wearing it in your next online match') : t('🌐 Wear it online ({n} of {total} tries left)', { n: me.tries?.left ?? 0, total: ONLINE_TRIES }));
  b.setAttribute('aria-pressed', String(marked));
  b.onclick = () => {
    markOnlineTry(marked ? null : item.id);
    ctx.rerender();
  };
  box.append(b, el('span', 'shop-note', t('Used when the match starts. Everyone sees it.')));
  return box;
}

/** Is the player's team (or their arena, music, sounds or buttons) using this look now? */
function using(item: ShopItem, team: TeamProfile): boolean {
  if (item.kind === 'arena') return chosenArena() === item.ref;
  if (item.kind === 'music') return chosenMusic() === item.ref;
  if (item.kind === 'sound') return chosenSounds() === item.ref;
  if (item.kind === 'hud') return chosenHud() === item.ref;
  return (team as unknown as Record<string, string>)[item.kind] === item.ref;
}

/** The fitting room: what's being tried, the total, Unlock all (or a cheaper set), Clear, and practice. */
function fittingBox(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const room = [...fittingRoom()];
  const looks = room.map(shopItem).filter(canFit);
  const todo = fitted(room, me.owned);
  const worn = fittingWorn(room);
  const box = el('section', 'fitting');
  box.setAttribute('aria-label', t('Fitting room'));

  const head = el('div', 'fitting-head');
  const tardi = el('span', 'fitting-tardi');
  tardi.innerHTML = itemArt(null, worn);
  const clear = el('button', 'hud-btn fitting-clear', t('Clear'));
  clear.onclick = () => {
    clearFitting();
    ctx.rerender();
  };
  head.append(tardi, el('b', '', t('Fitting room')), clear);

  const chips = el('ul', 'fitting-chips');
  for (const item of looks) {
    const own = me.owned.includes(item.id);
    const li = el('li', 'fit-chip' + (own ? ' owned' : '') + (state.preview === item ? ' here' : ''));
    const open = el('button', 'fit-chip-open');
    open.setAttribute('aria-label', t('Show {name}', { name: t(item.name) }));
    const art = el('span', 'fit-chip-art');
    art.innerHTML = itemArt(item, worn);
    open.append(art, el('span', 'fit-chip-name', own ? `${t(item.name)} ✓` : t(item.name)));
    open.onclick = () => {
      openItem(state, item);
      ctx.rerender();
    };
    const x = el('button', 'fit-chip-x', '×');
    x.setAttribute('aria-label', t('Take off {name}', { name: t(item.name) }));
    x.onclick = () => {
      takeOff(item.id);
      ctx.rerender();
    };
    li.append(open, x);
    chips.append(li);
  }

  const foot = el('div', 'fitting-foot');
  if (todo.length) {
    const sum = total(todo);
    foot.append(el('span', 'fit-total', t('Total: {price}', { price: totalLabel(sum) })));
    const check = unlockCheck(todo, me.owned, me.wallet);
    const deal = cheaperSet(todo, me.owned);
    if (!me.user) {
      const s = el('button', 'big-btn', t('Sign in to unlock'));
      s.onclick = () => ctx.go('account');
      foot.append(s);
    } else if (check.blocked.length) {
      foot.append(el('span', 'shop-short', t('Some of these need the plain look first.')));
    } else if (!check.ok) {
      if (check.needCoins > 0) {
        foot.append(el('span', 'shop-short', t('{price} · you need {n} more coins', { price: totalLabel(sum), n: formatNumber(check.needCoins) })));
        if (me.shop) {
          const get = el('button', 'big-btn', t('Get coins'));
          get.onclick = () => {
            usage('coinstap', { from: 'item' });
            showCoins(state);
            ctx.rerender();
          };
          foot.append(get);
        }
      } else foot.append(el('span', 'shop-short', t('{price} · {n} more Slime to go: keep playing!', { price: totalLabel(sum), n: formatNumber(check.needSlime) })));
    } else {
      const all = el('button', 'big-btn', t('Unlock all for {price}', { price: totalLabel(sum) }));
      all.disabled = ctx.busy;
      all.onclick = () =>
        ctx.run(async () => {
          for (const item of todo) await unlock(item.id);
        });
      foot.append(all);
    }
    if (deal && me.user) {
      const line = el('span', 'fit-deal', t('A set is cheaper: {name} for 🪙 {n} (saves 🪙 {saved})', { name: t(deal.bundle.name), n: formatNumber(deal.price), saved: formatNumber(deal.saves) }));
      foot.append(line);
      if (me.wallet.coins >= deal.price) {
        const buy = el('button', 'big-btn', t('Unlock the set for 🪙 {n}', { n: formatNumber(deal.price) }));
        buy.disabled = ctx.busy;
        buy.onclick = () => ctx.run(() => unlock(deal.bundle.id));
        foot.append(buy);
      }
    }
  } else if (looks.length) {
    // Bought: wear them all.
    const team = loadProfiles()[0];
    foot.append(el('span', 'shop-owned', t('Owned ✓')));
    const wearing = looks.every((i) => using(i, team));
    const wear = el('button', 'hud-btn', wearing ? t('Wearing the set ✓') : t('Wear the set on {team}', { team: team.name }));
    wear.disabled = wearing;
    wear.onclick = () => {
      const next: TeamProfile = { ...team };
      for (const item of looks) {
        if (item.kind === 'arena') chooseArena(item.ref);
        else if (item.kind === 'music') chooseMusic(item.ref);
        else if (item.kind === 'sound') chooseSounds(item.ref);
        else if (item.kind === 'hud') chooseHud(item.ref);
        else (next as unknown as Record<string, string>)[item.kind] = item.ref;
      }
      saveProfiles(updateProfile(loadProfiles(), 0, next));
      ctx.rerender();
    };
    foot.append(wear);
  }

  const play = practiceButton(null, ctx);
  box.append(head, chips, foot, play);
  if (looks.some((i) => NOT_IN_PRACTICE.includes(i.kind))) box.append(el('span', 'shop-note', t('Practice can’t show gravestones, own goals or pops: your tardigrade can’t be hurt there.')));
  return box;
}

/** A row of looks that scrolls sideways (the phone's home). */
function lookShelf(items: ShopItem[], me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const shelf = el('div', 'shop-shelf');
  for (const item of items) shelf.append(card(item, me, ctx, state));
  return shelf;
}

/** The wish list and the looks spotted on other players online (kept on this device): only what they hold. */
function shelfLooks(): { wishes: ShopItem[]; seen: ShopItem[] } {
  const known = (ids: string[]) => ids.map(shopItem).filter((i): i is ShopItem => !!i);
  return { wishes: known(wishesToGet()), seen: known(spottedLooks()) };
}

/** What the "Spotted online" shelf says about itself. */
const spottedNote = (): string => t('Looks you saw on other players in your online matches. Kept on this device only.');

/**
 * The Shop's own shelves, only when they have something: the wish list, and looks spotted on other
 * players online (kept on this device). Pull, not push: they live inside the Shop and nowhere else.
 */
function shelves(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement[] {
  const out: HTMLElement[] = [];
  const { wishes, seen } = shelfLooks();
  if (wishes.length) {
    const sec = el('section', 'shop-wishes');
    sec.append(el('h3', 'shop-section', t('♡ Wish list')), lookShelf(wishes, me, ctx, state));
    out.push(sec);
  }
  if (seen.length) {
    const sec = el('section', 'shop-spotted');
    sec.append(el('h3', 'shop-section', t('👀 Spotted online')), lookShelf(seen, me, ctx, state), el('p', 'account-note', spottedNote()));
    out.push(sec);
  }
  return out;
}

/** Its price (coins or Slime) in a small chip, or that you own it. */
function priceChip(item: ShopItem, me: MeResponse): HTMLElement {
  if (me.owned.includes(item.id)) return el('span', 'shop-owned', t('Owned ✓'));
  return el('span', 'shop-price' + (me.user && affordable(item, me) ? ' can' : ''), priceLabel(item));
}

function card(item: ShopItem, me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const has = me.owned.includes(item.id);
  const c = el('button', 'shop-card' + (has ? ' owned' : '') + (state.preview === item ? ' previewing' : ''));
  c.dataset.rarity = item.rarity;
  c.setAttribute('aria-label', has ? t('{name}, owned', { name: t(item.name) }) : `${t(item.name)}, ${priceLabel(item)}`);
  c.onclick = () => {
    openItem(state, item);
    ctx.rerender();
    // On narrow screens the stage is above the grid: bring it into view.
    document.querySelector('.shop-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const top = el('span', 'shop-card-top');
  top.append(el('span', `rarity rarity-${item.rarity}`, rarityLabel(item)));
  const art = el('span', 'shop-card-art');
  art.innerHTML = cardArt(item);
  const foot = el('span', 'shop-card-foot');
  foot.append(priceChip(item, me));
  c.append(top, art, el('b', 'shop-card-name', t(item.name)), foot);
  // Big screens: a look that moves plays its move while the mouse (or the keyboard) is on it.
  if (!phoneMenu() && MOVING.includes(item.kind)) {
    const play = (on: boolean) => art.classList.toggle('moving', on);
    c.onmouseenter = () => play(true);
    c.onmouseleave = () => play(false);
    c.onfocus = () => play(true);
    c.onblur = () => play(false);
  }
  return c;
}

/** A look on the big-screen home's shelves: small, its picture beside its name and price. */
function miniCard(item: ShopItem, me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const has = me.owned.includes(item.id);
  const c = el('button', 'shop-mini' + (has ? ' owned' : ''));
  c.dataset.rarity = item.rarity;
  c.setAttribute('aria-label', has ? t('{name}, owned', { name: t(item.name) }) : `${t(item.name)}, ${priceLabel(item)}`);
  c.onclick = () => {
    openItem(state, item);
    ctx.rerender();
  };
  const art = el('span', 'shop-mini-art');
  art.innerHTML = cardArt(item);
  const words = el('span', 'shop-mini-words');
  words.append(el('b', 'shop-mini-name', t(item.name)), priceChip(item, me));
  c.append(art, words);
  return c;
}

/** A bundle's picture: your tardi in its hat and skin, with its aim style and effect beside. */
function giftButton(me: MeResponse, ctx: HubContext, state: ShopState, id: string, art: string): HTMLElement {
  const b = el('button', 'hud-btn gift-btn', t('🎀 Give as a gift'));
  b.onclick = () =>
    openGiftDialog(me, id, art, b, () => {
      state.gifts.sent = null;
      ctx.rerender();
    });
  return b;
}

function bundleArt(b: Bundle): string {
  const team = loadProfiles()[0];
  const items = b.items.map(shopItem).filter((i): i is ShopItem => !!i);
  const ref = (kind: string, fallback: string) => items.find((i) => i.kind === kind)?.ref ?? fallback;
  const arena = items.find((i) => i.kind === 'arena');
  // Up to two more of the set's looks beside the tardi (aim and blast first, as before).
  const order = ['aim', 'fx', 'dance', 'party', 'trail', 'tag', 'splash', 'grave', 'pop', 'chute', 'rope', 'oops'];
  const chips = items.filter((i) => order.includes(i.kind)).sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind)).slice(0, 2);
  return `<span class="bundle-art">${arena ? `<span class="bundle-arena">${arenaSvg(arena.ref)}</span>` : ''}<span class="bundle-main">${mascotSvg(team.color, ref('hat', wearHat(team.hat)), ref('skin', wearSkin(team.skin)), ref('face', wearFace(team.face)))}</span>${chips
    .map((i) => `<span class="bundle-chip">${itemArt(i)}</span>`)
    .join('')}</span>`;
}

function bundleGrid(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const grid = el('div', 'shop-grid bundle-grid');
  for (const b of BUNDLES) {
    const price = bundlePrice(b, me.owned);
    const worth = bundleValue(b, me.owned);
    const c = el('button', 'shop-card bundle-card' + (price === 0 ? ' owned' : '') + (state.bundle === b ? ' previewing' : ''));
    c.setAttribute(
      'aria-label',
      price === 0 ? t('{name} bundle, owned', { name: t(b.name) }) : t('{name} bundle, {n} coins', { name: t(b.name), n: formatNumber(price) }),
    );
    c.onclick = () => {
      openItem(state, null, b);
      ctx.rerender();
      document.querySelector('.shop-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const top = el('span', 'shop-card-top');
    top.append(el('span', 'rarity rarity-bundle', t('{n} looks', { n: b.items.length })));
    if (price > 0 && worth > price) top.append(el('span', 'bundle-save', t('Save {pct}%', { pct: Math.round((1 - price / worth) * 100) })));
    const art = el('span', 'shop-card-art');
    art.innerHTML = bundleArt(b);
    const foot = el('span', 'shop-card-foot');
    if (price === 0) foot.append(el('span', 'shop-owned', t('Owned ✓')));
    else {
      foot.append(el('s', 'bundle-was', formatNumber(worth)), el('span', 'shop-price' + (me.user && me.wallet.coins >= price ? ' can' : ''), `🪙 ${formatNumber(price)}`));
    }
    c.append(top, art, el('b', 'shop-card-name', t(b.name)), foot);
    grid.append(c);
  }
  return grid;
}

/** The stage for a bundle: what's in it, what it costs, and unlocking or wearing the whole set. */
function bundleStage(b: Bundle, me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const box = el('div', 'shop-stage');
  box.dataset.rarity = 'bundle';
  const art = el('div', 'shop-stage-art');
  art.innerHTML = bundleArt(b);
  const info = el('div', 'shop-stage-info');
  box.append(art, info);
  info.append(el('span', 'rarity rarity-bundle', t('Bundle')), el('b', '', t(b.name)), el('span', '', t(b.blurb)));
  const list = el('ul', 'bundle-list');
  for (const id of b.items) {
    const item = shopItem(id);
    if (!item) continue;
    const owned = me.owned.includes(id);
    list.append(el('li', owned ? 'owned' : '', `${owned ? '✓' : '•'} ${t('{name} ({price})', { name: t(item.name), price: priceLabel(item) })}`));
  }
  info.append(list);
  const action = el('div', 'shop-stage-action');
  info.append(action);
  if (me.user) info.append(giftButton(me, ctx, state, b.id, bundleArt(b)));
  const price = bundlePrice(b, me.owned);
  const worth = bundleValue(b, me.owned);
  if (price === 0) {
    action.append(el('span', 'shop-owned', t('Owned ✓')));
    const team = loadProfiles()[0];
    const looks = b.items.map(shopItem).filter((i): i is ShopItem => !!i && i.kind !== 'weapon' && i.kind !== 'emote');
    const using = (i: ShopItem) =>
      i.kind === 'arena' ? chosenArena() : i.kind === 'music' ? chosenMusic() : i.kind === 'sound' ? chosenSounds() : i.kind === 'hud' ? chosenHud() : team[i.kind as 'hat' | 'skin' | 'aim' | 'fx' | 'dance' | 'grave' | 'face' | 'oops' | 'party' | 'pop' | 'chute' | 'rope' | 'trail' | 'tag' | 'splash'];
    const wearing = looks.every((i) => using(i) === i.ref);
    const wear = el('button', 'hud-btn', wearing ? t('Wearing the set ✓') : t('Wear the set on {team}', { team: team.name }));
    wear.disabled = wearing;
    wear.onclick = () => {
      const next: TeamProfile = { ...team };
      for (const id of b.items) {
        const item = shopItem(id);
        if (item?.kind === 'arena') chooseArena(item.ref);
        else if (item?.kind === 'music') chooseMusic(item.ref);
        else if (item?.kind === 'sound') chooseSounds(item.ref);
        else if (item?.kind === 'hud') chooseHud(item.ref);
        else if (item && item.kind !== 'weapon' && item.kind !== 'emote') next[item.kind] = item.ref;
      }
      saveProfiles(updateProfile(loadProfiles(), 0, next));
      ctx.rerender();
    };
    action.append(wear);
    return box;
  }
  action.append(el('span', 'bundle-deal', t('Worth 🪙 {worth} · you save 🪙 {saved}', { worth: formatNumber(worth), saved: formatNumber(worth - price) })));
  if (!me.user) {
    const s = el('button', 'big-btn', t('Sign in to unlock'));
    s.onclick = () => ctx.go('account');
    action.append(s);
    return box;
  }
  if (me.wallet.coins < price) {
    action.append(el('span', 'shop-short', t('{price} · you need {n} more coins', { price: `🪙 ${formatNumber(price)}`, n: formatNumber(price - me.wallet.coins) })));
    if (me.shop) {
      const get = el('button', 'big-btn', t('Get coins'));
      get.onclick = () => {
        usage('coinstap', { from: 'bundle' });
        showCoins(state);
        ctx.rerender();
      };
      action.append(get);
    }
    return box;
  }
  const buy = el('button', 'big-btn', t('Unlock the set for 🪙 {n}', { n: formatNumber(price) }));
  buy.title = t('{n} coins ({value})', { n: formatNumber(price), value: coinValue(price) });
  buy.disabled = ctx.busy;
  buy.onclick = () => ctx.run(() => unlock(b.id));
  action.append(buy);
  return box;
}

/**
 * How each pack is dressed up. Bigger packs have bonus coins, so "Best value"
 * goes on the one with the lowest price per coin (checked, not assumed), and
 * there's no "most popular" without sales to back it up (CMA: no misleading
 * claims).
 */
const PACK_LOOKS: Record<string, { art: string; name: string }> = {
  'coins:200': { art: 'pouch', name: tk('Pocket pouch') },
  'coins:500': { art: 'stack', name: tk('Coin stack') },
  'coins:1000': { art: 'chest', name: tk('Treasure chest') },
  'coins:2000': { art: 'vault', name: tk('Royal hoard') },
  'coins:5000': { art: 'mountain', name: tk('Mountain of coins') },
  'coins:10000': { art: 'dragon', name: tk("Dragon's hoard") },
};

/** The pack with the lowest price per coin. */
const bestValue = (): string => COIN_PACKS.reduce((a, b) => (pencePerCoin(b) < pencePerCoin(a) ? b : a)).id;

/** "0.83p a coin". */
const perCoin = (pence: number): string => t('{pence}p a coin', { pence: pence.toFixed(2) });

// In the phone apps coin packs are bought with the phone's store (Google Play
// on Android, the App Store on iOS), at the price the store shows the player
// (their currency): fetched once, then cached.
const inApp = (): boolean => isNativeApp();
const apple = (): boolean => appStoreName() === 'apple';
let inAppPrices: Record<string, string> | null = null;
let inAppPricesFailed = false;
let loadingPrices = false;
function loadInAppPrices(ctx: HubContext): void {
  if (inAppPrices || loadingPrices) return;
  loadingPrices = true;
  storePrices().then(
    (p) => {
      inAppPrices = p;
      inAppPricesFailed = false;
      loadingPrices = false;
      ctx.rerender();
    },
    () => {
      inAppPricesFailed = true;
      loadingPrices = false;
      ctx.rerender();
    },
  );
}
// The player's age band from Google Play (Brazil's Digital ECA): asked the
// first time the coin packs show in the app, then kept for the visit.
// Until it answers, the packs stay off, so nobody can buy before a block arrives.
let age: AgeSignal | null = null;
let ageDone = false;
let askingAge = false;
let ageCtx: HubContext | null = null;
let agePacks: HTMLElement | null = null;
onAgeSignalStale(() => {
  // Back from the Play Store or Family Link: ask again, packs off meanwhile.
  age = null;
  ageDone = false;
  if (agePacks?.isConnected) ageCtx?.rerender();
});
function loadAgeSignal(ctx: HubContext, packs: HTMLElement): void {
  ageCtx = ctx;
  agePacks = packs;
  if (ageDone || askingAge) return;
  askingAge = true;
  void ageSignal().then((a) => {
    askingAge = false;
    age = a;
    ageDone = true;
    if (agePacks?.isConnected) ageCtx?.rerender();
  });
}

/** The pack's price as the player will pay it. */
const packPrice = (p: { id: string; price: number }): string => (inApp() ? (inAppPrices?.[p.id] ?? '…') : formatPrice(p.price));

/** How many looks (you don't own) these coins could unlock, cheapest first; and whether that's all of them. */
function lookCount(coins: number, owned: string[]): { n: number; all: boolean } {
  const prices = SHOP_ITEMS.filter((i) => i.coins !== undefined && !owned.includes(i.id)).map((i) => i.coins!).sort((a, b) => a - b);
  let n = 0;
  let left = coins;
  for (const c of prices) {
    if (c > left) break;
    left -= c;
    n++;
  }
  return { n, all: n === prices.length && n > 0 };
}

/** Up to three looks a pack could unlock, priciest first, skipping what you own. */
function examples(coins: number, owned: string[]): ShopItem[] {
  const out: ShopItem[] = [];
  let left = coins;
  for (const item of SHOP_ITEMS.filter((i) => i.coins !== undefined && !owned.includes(i.id)).sort((a, b) => b.coins! - a.coins!)) {
    if (out.length === 3) break;
    if (item.coins! <= left && !out.some((o) => o.kind === item.kind && o.coins === item.coins)) {
      out.push(item);
      left -= item.coins!;
    }
  }
  return out;
}

/** Today's featured looks: three epic or legendary coin items, a different set each day. */
function featured(owned: string[]): ShopItem[] {
  const pool = SHOP_ITEMS.filter((i) => i.coins !== undefined && (i.rarity === 'legendary' || i.rarity === 'epic'));
  const fresh = pool.filter((i) => !owned.includes(i.id));
  const list = fresh.length >= 3 ? fresh : pool;
  const day = Math.floor(Date.now() / 86_400_000);
  return [0, 1, 2].map((k) => list[(day * 3 + k) % list.length]);
}

/**
 * The purchase confirmation, over the whole menu (like the team editor): the
 * pack, what it costs, the ticks the law needs, and Pay. Esc, the ×, or a tap
 * outside closes it; focus goes back to the pack.
 */
function openCheckout(me: MeResponse, ctx: HubContext, product: CoinPack | SupporterPack, from: HTMLElement): void {
  // A supporter pack (looks, bought in one go) or a coin pack: the same dialog, the same ticks the law needs.
  const supporter = 'storeId' in product ? product : null;
  const pack = supporter ? null : (product as CoinPack);
  if (pack) usage('coinspack', { pack: pack.id });
  const host = document.getElementById('ui') ?? document.body;
  const look = pack ? (PACK_LOOKS[pack.id] ?? { art: 'pouch', name: tk('Coins') }) : { art: 'pouch', name: supporter!.name };
  const total = pack ? packTotal(pack) : 0;
  const overlay = el('div', 'editor-overlay checkout-overlay');
  const box = el('div', 'coin-dialog');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'coin-dialog-title');
  // Everything behind the dialog is out of reach (Tab, clicks, screen readers) until it closes.
  const behind = document.querySelector<HTMLElement>('.hub');
  if (behind) behind.inert = true;
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
    if (behind) behind.inert = false;
    from.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  overlay.onclick = (e) => {
    if (e.target === overlay) close();
  };
  const x = el('button', 'coin-dialog-x', '×');
  x.setAttribute('aria-label', t('Close'));
  x.onclick = close;

  const art = el('div', 'coin-dialog-art');
  art.innerHTML = supporter ? supporterArt(supporter) : packArt(look.art);
  const title = el('h2', 'coin-dialog-title', t(look.name));
  title.id = 'coin-dialog-title';
  let coins: HTMLElement;
  let sub: HTMLElement;
  if (pack) {
    coins = el('div', 'coin-dialog-coins', t('🪙 {n} coins', { n: formatNumber(total) }));
    const rate = inApp() ? '' : perCoin(pencePerCoin(pack));
    sub = el('div', 'coin-dialog-sub', pack.bonus ? t('{coins} + {bonus} bonus', { coins: formatNumber(pack.coins), bonus: formatNumber(pack.bonus) }) + (rate ? ` · ${rate}` : '') : rate);
  } else {
    coins = supporterItems(supporter!);
    sub = el('div', 'coin-dialog-sub', t(supporter!.blurb));
  }
  // The pack on top (on the left on short landscape screens), what to do below (or beside).
  const head = el('div', 'coin-dialog-head');
  head.append(art, title, coins, sub);
  const body = el('div', 'coin-dialog-body');
  box.append(x, head, body);

  if (!me.user) {
    const b = el('button', 'big-btn', supporter ? t('Sign in to buy it') : t('Sign in to buy coins'));
    b.onclick = () => {
      close();
      ctx.go('account');
    };
    body.append(el('p', 'account-note', supporter ? t('Looks are kept on your account, so you need one to buy them. It only takes a moment.') : t('Coins are kept on your account, so you need one to buy them. It only takes a moment.')), b);
  } else {
    const consent = el('label', 'account-check');
    const tick = el('input');
    tick.type = 'checkbox';
    const text = el('span');
    text.append(
      ...withNodes(
        supporter
          ? t("I want my {name} straight away, and I understand that once it's delivered I lose my 14-day right to cancel. My other rights, such as if something doesn't work, aren't affected ({terms} §5).", { name: t(supporter.name) })
          : t("I want my {n} coins straight away, and I understand that once they're delivered I lose my 14-day right to cancel. My other rights, such as if something doesn't work, aren't affected ({terms} §5).", {
              n: formatNumber(total),
            }),
        { terms: legalLink('terms-of-service', t('Terms')) },
      ),
    );
    consent.append(tick, text);
    // Every pack also needs a grown-up's say-so (Terms 5.1.1).
    const adult = el('label', 'account-check');
    const adultTick = el('input');
    adultTick.type = 'checkbox';
    adult.append(adultTick, el('span', '', t("I'm 18 or over, or a parent or carer has said yes to this purchase.")));
    const payLabel = t('Pay {price}', { price: packPrice(product) });
    const pay = el('button', 'big-btn coin-dialog-pay', payLabel);
    const error = el('p', 'coin-dialog-error');
    error.setAttribute('role', 'alert');
    const hint = el('p', 'coin-dialog-hint', t('Tick both boxes to continue'));
    let busy = false;
    const update = () => {
      const ready = tick.checked && adultTick.checked;
      pay.disabled = !ready || busy;
      hint.hidden = ready;
    };
    tick.onchange = update;
    adultTick.onchange = update;
    pay.onclick = async () => {
      busy = true;
      pay.textContent = !inApp() ? t('Opening secure checkout…') : apple() ? t('Opening the App Store…') : t('Opening Google Play…');
      update();
      error.textContent = '';
      const again = () => {
        busy = false;
        pay.textContent = payLabel;
        update();
      };
      // Anonymous counts of how far buying gets (docs/USAGE.md): the store and the step, nothing else.
      const store = !inApp() ? 'stripe' : apple() ? 'appstore' : 'play';
      usage('checkout', { store, step: 'start' });
      try {
        if (!inApp()) {
          // (Done or cancelled is counted when Stripe sends the player back.)
          await buyCoins(product.id, tick.checked, adultTick.checked);
          return;
        }
        const r = await buyCoinsInApp(product.id);
        usage('checkout', { store, step: r.result === 'cancelled' ? 'cancel' : r.result });
        if (r.result === 'cancelled') return again();
        close();
        if (supporter && r.result === 'done') return thankSupporter(supporter);
        ctx.notify(
          supporter
            ? apple()
              ? t('Thanks! Your payment is still going through: your pack will appear as soon as the App Store confirms it.')
              : t('Thanks! Your payment is still going through: your pack will appear as soon as Google Play confirms it.')
            : r.result === 'done'
            ? t('Thanks! {n} coins are in your wallet.', { n: formatNumber(r.coins || total) })
            : apple()
              ? t('Thanks! Your payment is still going through: the coins will appear as soon as the App Store confirms it.')
              : t('Thanks! Your payment is still going through: the coins will appear as soon as Google Play confirms it.'),
        );
      } catch (e) {
        usage('checkout', { store, step: 'fail' });
        error.textContent = t(e instanceof Error ? e.message : String(e));
        again();
      }
    };
    body.append(consent, adult);
    body.append(pay, hint, error, el('p', 'coin-dialog-small', !inApp() ? t("🔒 You pay on Stripe's secure page. Prices include VAT.") : apple() ? t('🔒 You pay with the App Store. Prices include tax.') : t('🔒 You pay with Google Play. Prices include tax.')));
    update();
  }
  overlay.append(box);
  host.append(overlay);
  (box.querySelector<HTMLElement>('input, .big-btn') ?? x).focus();
}

/** A supporter pack's picture: your tardigrade in the pack's cap and skin. */
function supporterArt(p: SupporterPack): string {
  const team = loadProfiles()[0];
  const hat = p.items.find((i) => i.startsWith('hat:'))?.slice(4) ?? wearHat(team.hat);
  const skin = p.items.find((i) => i.startsWith('skin:'))?.slice(5) ?? wearSkin(team.skin);
  return mascotSvg(team.color, hat, skin);
}

/** What's in a supporter pack: a little picture of each look, and its badge. */
function supporterItems(p: SupporterPack): HTMLElement {
  const row = el('div', 'supporter-items');
  for (const id of p.items) {
    const item = promoItem(id) ?? shopItem(id);
    if (!item) continue;
    const m = el('span', 'pack-eg-item');
    m.title = t(item.name);
    m.setAttribute('aria-label', t(item.name));
    m.innerHTML = itemArt(item);
    row.append(m);
  }
  const badge = el('span', 'supporter-badge-chip', p.badge === 'patron' ? '💖' : '💛');
  badge.title = p.badge === 'patron' ? t('A 💖 badge by your name online') : t('A 💛 badge by your name online');
  row.append(badge);
  return row;
}

/** Bought: say thank you, with what came in it. */
function thankSupporter(p: SupporterPack): void {
  showRewardPop({
    badge: p.badge === 'patron' ? '💖' : '💛',
    title: t('Thank you!'),
    text: t('You’re backing TardiGeddon at launch, and it means a lot. Your {name} is in: find the looks in ✎ Customise team and the World button.', { name: t(p.name) }),
    items: p.items,
    button: t('Brilliant!'),
  });
}

/** The last day of the supporter sale, in the player's language. */
function saleEnds(): string {
  return new Date(`${SUPPORTER_SALE.until}T12:00:00Z`).toLocaleDateString(lang(), { day: 'numeric', month: 'long' });
}

/**
 * Supporter packs, at the top of the shop while the sale runs: looks bought
 * in one go with money, never sold again after SUPPORTER_SALE.
 */
function supporterSection(me: MeResponse, ctx: HubContext): HTMLElement | null {
  // In the apps, only packs the store sells (its product is live): until then, no section there at all.
  if (inApp()) loadInAppPrices(ctx);
  const packs = SUPPORTER_PACKS.filter((p) => !inApp() || inAppPrices?.[p.id]);
  if (!packs.length) return null;
  const box = el('section', 'supporter-section');
  const head = el('div', 'supporter-head');
  head.append(
    el('h3', 'supporter-title', t('💛 Back TardiGeddon at launch')),
    el('p', 'supporter-sub', t('Limited time: on sale until {date}, then never again. Looks only, like everything here.', { date: saleEnds() })),
  );
  box.append(head);
  const grid = el('div', 'supporter-grid');
  for (const p of packs) {
    const owned = p.items.every((i) => me.owned.includes(i));
    const card = el('div', 'supporter-card' + (p.badge === 'patron' ? ' patron' : ''));
    const art = el('div', 'supporter-art');
    art.innerHTML = supporterArt(p);
    const buy = el('button', 'big-btn supporter-buy', owned ? t('✔ Yours') : packPrice(p));
    buy.disabled = owned;
    buy.onclick = () => openCheckout(me, ctx, p, buy);
    card.append(art, el('b', 'supporter-name', t(p.name)), supporterItems(p), el('p', 'supporter-blurb', t(p.blurb)), buy);
    grid.append(card);
  }
  box.append(grid);
  const restore = restoreButton(me, ctx);
  if (restore) box.append(restore);
  return box;
}

/** Apple requires a way to get one-time purchases back (a new phone, a reinstall). */
function restoreButton(me: MeResponse, ctx: HubContext): HTMLElement | null {
  if (!(inApp() && apple() && me.user)) return null;
  const restore = el('button', 'link-btn supporter-restore', t('Restore purchases'));
  restore.onclick = () =>
    ctx.run(async () => {
      const n = await restoreAppStorePurchases();
      ctx.notify(n ? t('Your supporter packs are back.') : t('No supporter packs to restore on this Apple ID.'));
    });
  return restore;
}

/**
 * The big-screen home's slim take on the Supporter packs while their sale runs: a heading and a
 * line, then each pack's picture, name and price in one row, with the same checkout.
 */
function supporterStrip(me: MeResponse, ctx: HubContext): HTMLElement | null {
  if (inApp()) loadInAppPrices(ctx);
  const packs = SUPPORTER_PACKS.filter((p) => !inApp() || inAppPrices?.[p.id]);
  if (!packs.length) return null;
  const box = el('section', 'supporter-strip');
  const head = el('div', 'supporter-strip-head');
  head.append(
    el('h3', 'supporter-strip-title', t('💛 Back TardiGeddon at launch')),
    el('p', 'supporter-strip-sub', t('Limited time: on sale until {date}, then never again. Looks only, like everything here.', { date: saleEnds() })),
  );
  box.append(head);
  const row = el('div', 'supporter-strip-packs');
  for (const p of packs) {
    const owned = p.items.every((i) => me.owned.includes(i));
    const chip = el('div', 'supporter-chip' + (p.badge === 'patron' ? ' patron' : ''));
    const art = el('span', 'supporter-chip-art');
    art.innerHTML = supporterArt(p);
    const buy = el('button', 'big-btn supporter-chip-buy', owned ? t('✔ Yours') : packPrice(p));
    buy.disabled = owned;
    buy.setAttribute('aria-label', `${t(p.name)}: ${owned ? t('✔ Yours') : packPrice(p)}`);
    buy.onclick = () => openCheckout(me, ctx, p, buy);
    chip.append(art, el('b', 'supporter-chip-name', t(p.name)), buy);
    row.append(chip);
  }
  box.append(row);
  const restore = restoreButton(me, ctx);
  if (restore) box.append(restore);
  return box;
}

function coinPacks(me: MeResponse, ctx: HubContext): HTMLElement {
  const box = el('div', 'shop-coins');

  const head = el('div', 'coins-head');
  const icon = el('span', 'coins-head-icon');
  icon.innerHTML = coinIcon();
  head.append(
    icon,
    el('h3', '', t('Get coins')),
    el(
      'span',
      '',
      inApp()
        ? t('Coins unlock hats, skins, aim styles, effects and bundles. Bigger packs come with bonus coins. Prices include tax.')
        : t('Coins unlock hats, skins, aim styles, effects and bundles. Bigger packs come with bonus coins. Prices include VAT.'),
    ),
  );
  box.append(head);
  const rules = inApp() ? coinRules(age, apple() ? 'appstore' : 'play') : {};
  if (inApp()) {
    loadInAppPrices(ctx);
    loadAgeSignal(ctx, box);
    if (inAppPricesFailed) {
      box.append(el('p', 'account-note', apple() ? t("Couldn't get prices from the App Store. Check your connection, then open the shop again.") : t("Couldn't get prices from Google Play. Check your connection, then open the shop again.")));
    }
    if (rules.blocked) box.append(el('p', 'account-note coin-age', t(rules.blocked)));
    else if (rules.note) box.append(el('p', 'account-note coin-age', t(rules.note)));
  }

  const grid = el('div', 'coin-grid');
  const best = bestValue();
  for (const p of COIN_PACKS) {
    const look = PACK_LOOKS[p.id];
    const packName = look ? t(look.name) : t('{n} coins', { n: formatNumber(p.coins) });
    const total = packTotal(p);
    const tag = p.id === best ? t('Best value') : p.bonus ? t('+{pct}% bonus', { pct: Math.round((p.bonus / p.coins) * 100) }) : '';
    const b = el('button', 'coin-pack' + (tag ? ' tagged' : '') + (p.id === best ? ' best' : ''));
    b.setAttribute('aria-label', t('{n} coins for {price}', { n: formatNumber(total), price: packPrice(p) }));
    if (tag) b.append(el('span', 'pack-tag', tag));
    const art = el('span', 'pack-art');
    art.innerHTML = packArt(look?.art ?? 'pouch');
    const ex = examples(total, me.owned);
    const exBox = el('span', 'pack-examples');
    if (ex.length) {
      const count = lookCount(total, me.owned);
      exBox.append(el('span', 'pack-eg', count.all ? t('Enough for every look in the shop!') : count.n > 3 ? t('Enough for up to {n} looks, e.g.', { n: count.n }) : t('Enough for e.g.')));
      const row = el('span', 'pack-eg-row');
      for (const item of ex) {
        const m = el('span', 'pack-eg-item');
        m.title = t('{name} ({price})', { name: t(item.name), price: priceLabel(item) });
        m.innerHTML = itemArt(item);
        row.append(m);
      }
      exBox.append(row);
    }
    const bonus = el('span', 'pack-bonus' + (p.bonus ? '' : ' none'), p.bonus ? t('{coins} + {bonus} bonus', { coins: formatNumber(p.coins), bonus: formatNumber(p.bonus) }) : t('No bonus'));
    b.append(
      art,
      el('span', 'pack-name', packName),
      el('b', 'pack-coins', `🪙 ${formatNumber(total)}`),
      bonus,
      exBox,
      el('span', 'pack-rate', inApp() ? '' : perCoin(pencePerCoin(p))),
      el('span', 'pack-price', packPrice(p)),
    );
    // In the app, not until the store's price is known (it must be the price shown).
    b.disabled = inApp() && (!inAppPrices?.[p.id] || !ageDone || !!rules.blocked);
    b.onclick = () => openCheckout(me, ctx, p, b);
    grid.append(b);
  }
  box.append(grid, el('p', 'coins-pick', t('👆 Tap a pack to buy it')));

  const trust = el('ul', 'coin-trust');
  const trustLines = !inApp()
    ? [t('🔒 Secure checkout by Stripe'), t('🧾 Receipt by email'), t('🪙 Coins stay with your account'), t('✅ Looks only: never pay-to-win')]
    : apple()
      ? [t('🔒 Secure checkout by the App Store'), t('🧾 Receipt from Apple'), t('🪙 Coins stay with your account'), t('✅ Looks only: never pay-to-win')]
      : [t('🔒 Secure checkout by Google Play'), t('🧾 Receipt from Google'), t('🪙 Coins stay with your account'), t('✅ Looks only: never pay-to-win')];
  for (const line of trustLines) trust.append(el('li', '', line));
  box.append(trust, el('p', 'account-note', t('Coins have no cash value. Under 18? Please ask a parent or carer before buying.')));
  return box;
}

// ---- Phones: home, list and item pages (docs/SHOP_REWORK.md §2) ----

const kindLabel = (k: Category): string => t(CATEGORIES.find(([c]) => c === k)?.[1] ?? k);

/** The name of a kind of look ("🎩 Hats"), for "Their style". */
export const lookKindName = (k: ItemKind): string => kindLabel(k);
/** A label without its leading emoji (the tiles show a picture instead). */
const plain = (label: string): string => label.replace(/^\S+\s+/u, '');

/** The items the phone list shows: the group (or one kind of it), then the filters. */
function listItems(me: MeResponse, state: ShopState): ShopItem[] {
  const group = GROUPS.find((g) => g.id === state.group);
  if (!group) return [];
  return SHOP_ITEMS.filter((i) => {
    if (!group.kinds.includes(i.kind)) return false;
    if (state.category !== 'all' && i.kind !== state.category) return false;
    if (state.notOwned && me.owned.includes(i.id)) return false;
    if (state.money === 'coins' && i.coins === undefined) return false;
    if (state.money === 'slime' && i.coins !== undefined) return false;
    if (state.money === 'afford' && (!me.user || !affordable(i, me))) return false;
    return true;
  });
}

/** One scrolling area that remembers where it was for this page. */
function scrolled(body: HTMLElement, key: string, state: ShopState): HTMLElement {
  if (state.scroll.key !== key) state.scroll = { key, top: 0 };
  body.onscroll = () => (state.scroll = { key, top: body.scrollTop });
  queueMicrotask(() => {
    if (state.scroll.key === key) body.scrollTop = state.scroll.top;
  });
  return body;
}

/** The wallet strip along the top of the home: Get coins and Free stuff (big screens also show what's in the wallet). */
function shopStrip(me: MeResponse, ctx: HubContext, state: ShopState, wide: boolean): HTMLElement {
  const strip = el('div', 'shop-strip');
  if (wide && me.user) {
    const wallet = el('div', 'shop-wallet');
    const coinBox = el('div', 'wallet-chip');
    coinBox.append(el('b', '', `🪙 ${formatNumber(me.wallet.coins)}`), el('span', '', t('coins')));
    const slimeBox = el('div', 'wallet-chip slime');
    slimeBox.append(el('b', '', `🟢 ${formatNumber(me.wallet.slime)}`), el('span', '', t('Slime')));
    wallet.append(coinBox, slimeBox);
    strip.append(wallet);
  }
  if (me.shop) {
    const coins = el('button', 'big-btn shop-strip-btn', t('🪙 Get coins'));
    coins.onclick = () => {
      usage('coinstap', { from: 'tab' });
      showCoins(state);
      ctx.rerender();
    };
    strip.append(coins);
  }
  const free = el('button', 'big-btn shop-strip-btn shop-strip-free', t('🎁 Free stuff'));
  free.onclick = () => {
    showCategory(state, 'free');
    ctx.rerender();
  };
  strip.append(free);
  if (!me.user) {
    const sign = el('button', 'hud-btn shop-strip-btn', t('Sign in to start collecting'));
    sign.onclick = () => ctx.go('account');
    strip.append(sign);
  }
  return strip;
}

/** The group tiles (and Bundles, and Gifts for a signed-in player): each opens a list. Big screens add how much of it you own, as a bar. */
function shopTiles(me: MeResponse, ctx: HubContext, state: ShopState, wide: boolean): HTMLElement {
  const tiles = el('div', 'shop-tiles');
  for (const g of GROUPS) {
    const items = SHOP_ITEMS.filter((i) => g.kinds.includes(i.kind));
    const have = items.filter((i) => me.owned.includes(i.id)).length;
    const tile = el('button', 'shop-tile');
    tile.dataset.group = g.id;
    tile.setAttribute('aria-label', `${t(g.label)}: ${t('{have} of {n} owned', { have, n: items.length })}`);
    const art = el('span', 'shop-tile-art');
    art.innerHTML = g.id === 'tardi' ? itemArt(null) : g.id === 'weapons' ? '<span class="shop-tile-emoji">💥</span>' : itemArt(items.find((i) => i.rarity !== 'common') ?? items[0] ?? null);
    tile.append(art, el('b', 'shop-tile-name', plain(t(g.label))), el('span', 'shop-tile-count', t('{have} of {n} owned', { have, n: items.length })));
    if (wide) {
      const bar = el('span', 'shop-tile-bar');
      bar.setAttribute('aria-hidden', 'true');
      const fill = el('i');
      fill.style.setProperty('--have', String(items.length ? have / items.length : 0));
      bar.append(fill);
      tile.append(bar);
    }
    tile.onclick = () => {
      state.group = g.id;
      state.category = 'all';
      state.view = 'list';
      ctx.rerender();
    };
    tiles.append(tile);
  }
  const extra: [Category, string, string][] = [['bundle', t('🎁 Bundles'), '<span class="shop-tile-emoji">🎁</span>']];
  if (me.user) extra.push(['gift', t('🎀 Gifts'), '<span class="shop-tile-emoji">🎀</span>']);
  // Big screens: Bundles last, so with an odd number of tiles it's the wide one.
  if (wide) extra.reverse();
  for (const [c, label, artHtml] of extra) {
    const tile = el('button', 'shop-tile');
    tile.dataset.group = c;
    const art = el('span', 'shop-tile-art');
    art.innerHTML = artHtml;
    tile.append(art, el('b', 'shop-tile-name', plain(label)));
    if (c === 'bundle') tile.append(el('span', 'shop-tile-count', t('{n} sets', { n: BUNDLES.length })));
    tile.onclick = () => {
      showCategory(state, c);
      ctx.rerender();
    };
    tiles.append(tile);
  }
  return tiles;
}

function homePage(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  if (!phoneMenu()) return deskHomePage(me, ctx, state);
  const body = el('div', 'shop-body shop-home');
  body.append(shopStrip(me, ctx, state, false), shopTiles(me, ctx, state, false), ...shelves(me, ctx, state));

  body.append(el('h3', 'shop-section', t('✨ Featured looks')));
  const shelf = el('div', 'shop-shelf');
  for (const item of featured(me.owned)) shelf.append(card(item, me, ctx, state));
  body.append(shelf);

  const supporters = me.supporterSale && me.shop ? supporterSection(me, ctx) : null;
  if (supporters) body.append(supporters);
  return scrolled(body, 'home', state);
}

// ---- Big screens: the home is a storefront that fits the screen (docs/SHOP_REWORK.md §2) ----

/** The wallet strip; the showcase beside the group tiles; then one row of shelves (wish list, spotted online, Supporter packs). */
function deskHomePage(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const body = el('div', 'shop-body shop-home shop-home-desk');
  const main = el('div', 'shop-home-main');
  main.append(showcase(me, ctx, state), shopTiles(me, ctx, state, true));
  body.append(shopStrip(me, ctx, state, true), main);
  const shelves = deskShelves(me, ctx, state);
  if (shelves) body.append(shelves);
  return scrolled(body, 'home', state);
}

/**
 * Today's featured look, big, on a spotlight in its rarity's colour; a look that moves plays its move
 * (the same pictures as the item page). The other two picks are small buttons that swap it in.
 */
function showcase(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const picks = featured(me.owned);
  const lead = picks.findIndex((i) => MOVING.includes(i.kind));
  const at = state.pick !== null && picks[state.pick] ? state.pick : Math.max(0, lead);
  const item = picks[at];
  const open = () => {
    openItem(state, item);
    ctx.rerender();
  };

  const box = el('section', 'shop-showcase');
  box.dataset.rarity = item.rarity;
  box.setAttribute('aria-label', t('✨ Featured looks'));
  const body = el('div', 'show-body');
  const stage = el('div', 'show-stage');
  stage.onclick = open;
  const rays = el('span', 'show-rays');
  rays.setAttribute('aria-hidden', 'true');
  const art = el('div', 'show-art' + (MOVING.includes(item.kind) ? ' moving' : ''));
  art.innerHTML = itemArt(item);
  art.setAttribute('aria-hidden', 'true');
  stage.append(rays, el('span', 'show-ground'), art);
  for (let i = 0; i < 5; i++) {
    const spark = el('span', 'show-spark', '✦');
    spark.setAttribute('aria-hidden', 'true');
    spark.style.setProperty('--i', String(i));
    stage.append(spark);
  }

  const info = el('div', 'show-info');
  const kicker = el('div', 'show-kicker');
  kicker.append(el('span', 'show-kicker-label', t('✨ Featured looks')), el('span', `rarity rarity-${item.rarity}`, rarityLabel(item)));
  const buy = el('div', 'show-buy');
  const go = el('button', 'big-btn show-go', canFit(item) ? t('Try it on') : t('Take a look'));
  go.onclick = open;
  buy.append(priceChip(item, me), go);
  // The other picks sit on the stage's floor: tap one and it takes the spotlight.
  const picksRow = el('div', 'show-picks');
  picks.forEach((pick, k) => {
    const b = el('button', 'show-pick' + (k === at ? ' on' : ''));
    b.dataset.rarity = pick.rarity;
    b.title = t(pick.name);
    b.setAttribute('aria-label', t('Show {name}', { name: t(pick.name) }));
    b.setAttribute('aria-pressed', String(k === at));
    b.innerHTML = `<span class="show-pick-art">${itemArt(pick)}</span>`;
    b.onclick = (e) => {
      e.stopPropagation();
      state.pick = k;
      ctx.rerender();
    };
    picksRow.append(b);
  });
  stage.append(picksRow);
  info.append(kicker, el('b', 'show-name', t(item.name)), el('span', 'show-blurb', t(item.blurb)), buy);
  body.append(stage, info);
  box.append(body);
  return box;
}

/** One row under the showcase: only the shelves that have something (wish list, spotted online, the Supporter packs). Null when none. */
function deskShelves(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement | null {
  const { wishes, seen } = shelfLooks();
  const supporters = me.supporterSale && me.shop ? supporterStrip(me, ctx) : null;
  if (!wishes.length && !seen.length && !supporters) return null;
  const row = el('div', 'shop-shelves');
  const shelf = (cls: string, title: string, items: ShopItem[], note?: string) => {
    const sec = el('section', `shop-shelf-panel ${cls}`);
    const head = el('div', 'shop-shelf-head');
    head.append(el('h3', 'shop-section', title));
    if (note) head.append(el('p', 'shop-shelf-note', note));
    const minis = el('div', 'shop-minis');
    for (const item of items) minis.append(miniCard(item, me, ctx, state));
    sec.append(head, minis);
    row.append(sec);
  };
  if (wishes.length) shelf('shop-wishes', t('♡ Wish list'), wishes);
  if (seen.length) shelf('shop-spotted', t('👀 Spotted online'), seen.slice(0, 3), spottedNote());
  if (supporters) row.append(supporters);
  return row;
}

/** ← Back on big screens (the phone has the top bar's): one step out, like Escape. Says so when it goes back to an online room. */
function backButton(ctx: HubContext, state: ShopState): HTMLElement {
  const b = el('button', 'hud-btn shop-back', state.room ? t('← Back to the room') : t('← Back'));
  b.onclick = () => {
    if (shopBack(state)) ctx.rerender();
  };
  return b;
}

function listPage(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const desk = !phoneMenu();
  const wrap = el('div', 'shop-list');
  const group = GROUPS.find((g) => g.id === state.group);
  const head = el('div', 'shop-list-head');
  if (desk) head.append(backButton(ctx, state));
  // (The coin packs have their own heading.)
  if (state.category !== 'coins' || group) head.append(el('h2', 'shop-list-title', group ? t(group.label) : kindLabel(state.category)));
  if (head.childElementCount) wrap.append(head);
  const body = el('div', 'shop-body');

  if (!group) {
    // Bundles, gifts, the coin packs and Free stuff sit on the page; Free stuff is made of cards of its own.
    if (desk && state.category !== 'free') wrap.classList.add('card');
    if (state.category === 'coins') {
      const supporters = me.supporterSale && me.shop ? supporterSection(me, ctx) : null;
      if (supporters) body.append(supporters);
      body.append(coinPacks(me, ctx));
      if (me.shop && me.user && me.receipts !== false) {
        const manage = el('button', 'hud-btn shop-manage', t('🧾 Purchases & receipts'));
        manage.disabled = ctx.busy;
        manage.onclick = () => ctx.run(managePurchases);
        body.append(manage);
      }
    } else if (state.category === 'gift') body.append(giftsTab(me, ctx, state.gifts, giftName));
    else if (state.category === 'free') body.append(freeStuff(me, ctx));
    else {
      body.append(
        bundleGrid(me, ctx, state),
        el('p', 'account-note', t('A bundle costs less than its looks one by one. Already own some of it? You only pay for the rest, at the same discount.')),
      );
    }
    wrap.append(scrolled(body, `list:${state.category}`, state));
    return wrap;
  }
  if (desk) wrap.classList.add('card');

  // The group's kinds (when there's more than one), then the filters.
  if (group.kinds.length > 1) {
    const pills = el('div', 'seg shop-pills');
    for (const c of ['all', ...group.kinds] as Category[]) {
      const b = el('button', 'seg-btn' + (state.category === c ? ' on' : ''), c === 'all' ? t('All') : kindLabel(c));
      b.setAttribute('aria-pressed', String(state.category === c));
      b.onclick = () => {
        state.category = c;
        ctx.rerender();
      };
      pills.append(b);
    }
    head.append(pills);
  }
  const filters = el('div', 'shop-filters');
  const chip = (label: string, on: boolean, onTap: () => void) => {
    const b = el('button', 'shop-chip' + (on ? ' on' : ''), label);
    b.setAttribute('aria-pressed', String(on));
    b.onclick = () => {
      onTap();
      ctx.rerender();
    };
    filters.append(b);
  };
  chip(t('Not owned'), state.notOwned, () => (state.notOwned = !state.notOwned));
  if (me.user) chip(t('Can afford'), state.money === 'afford', () => (state.money = state.money === 'afford' ? 'any' : 'afford'));
  if (group.id !== 'weapons') {
    chip(t('🪙 Coins'), state.money === 'coins', () => (state.money = state.money === 'coins' ? 'any' : 'coins'));
    chip(t('🟢 Slime'), state.money === 'slime', () => (state.money = state.money === 'slime' ? 'any' : 'slime'));
  }
  head.append(filters);

  const items = listItems(me, state);
  if (desk) head.querySelector('.shop-list-title')?.after(el('span', 'shop-list-count', t('{n} looks', { n: items.length })));
  if (items.length) {
    const grid = el('div', 'shop-grid');
    for (const item of items) grid.append(card(item, me, ctx, state));
    body.append(grid);
  } else {
    const empty = el('div', 'shop-empty');
    const all = el('button', 'hud-btn', t('Show everything'));
    all.onclick = () => {
      state.notOwned = false;
      state.money = 'any';
      state.category = 'all';
      ctx.rerender();
    };
    empty.append(el('p', '', state.notOwned && state.money === 'any' ? t('You own everything here. Nice!') : t('Nothing here with these filters.')), all);
    body.append(empty);
  }
  if (group.id === 'weapons') {
    body.append(el('p', 'account-note', t('Earn Slime in every online game and in one-on-one games against the CPU (up to 200 Slime a day from CPU games). Unlocked weapons appear in the matches you start.')));
  }
  wrap.append(scrolled(body, `list:${group.id}:${state.category}`, state));
  return wrap;
}

/** One look (or bundle) on its own page, with the list's previous and next beside it. */
function itemPage(me: MeResponse, ctx: HubContext, state: ShopState): HTMLElement {
  const wrap = el('div', 'shop-item-page');
  if (!phoneMenu()) wrap.append(backButton(ctx, state));
  const list = state.from === 'list' && state.preview ? listItems(me, state) : [];
  const at = state.preview ? list.indexOf(state.preview) : -1;
  const step = (by: number, label: string, text: string) => {
    const b = el('button', 'hud-btn shop-step', text);
    b.setAttribute('aria-label', label);
    const to = list[at + by];
    b.disabled = !to;
    b.onclick = () => {
      if (!to) return;
      state.preview = to;
      ctx.rerender();
    };
    return b;
  };
  const show = at >= 0 && list.length > 1;
  if (show) wrap.append(step(-1, t('Previous look'), '‹'));
  wrap.append(stage(me, ctx, state));
  if (show) wrap.append(step(1, t('Next look'), '›'));
  return wrap;
}
