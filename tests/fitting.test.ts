import { describe, expect, it } from 'vitest';
import { BUNDLES, SHOP_ITEMS, bundlePrice, shopItem } from '../src/shop/catalog';
import { WISH_MAX } from '../src/shop/tryOn';
import { SPOTTED_MAX, TEAM_LOOKS, addWish, canFit, cheaperSet, closestSlimeWish, dropWish, fitted, fittingWorn, mergeSpotted, shopLooksOn, swapWish, takeOffLook, total, tryOnLook, unlockCheck } from '../src/shop/fitting';

const coinItems = (kind: string) => SHOP_ITEMS.filter((i) => i.kind === kind && i.coins !== undefined && !i.requires);

describe('the fitting room', () => {
  it('takes looks, but not weapons or emotes', () => {
    expect(canFit(shopItem('hat:party'))).toBe(true);
    expect(canFit(SHOP_ITEMS.find((i) => i.kind === 'weapon'))).toBe(false);
    expect(canFit(SHOP_ITEMS.find((i) => i.kind === 'emote'))).toBe(false);
    expect(tryOnLook([], SHOP_ITEMS.find((i) => i.kind === 'weapon')!.id)).toEqual([]);
    expect(tryOnLook([], 'hat:nonsense')).toEqual([]);
  });

  it('wears a hat, a skin and a face at once, and a second hat replaces the first', () => {
    const [h1, h2] = coinItems('hat');
    const skin = coinItems('skin')[0];
    const face = coinItems('face')[0];
    let room = tryOnLook([], h1.id);
    room = tryOnLook(room, skin.id);
    room = tryOnLook(room, face.id);
    expect(room).toEqual([h1.id, skin.id, face.id]);
    expect(fittingWorn(room)).toEqual({ hat: h1.ref, skin: skin.ref, face: face.ref });
    room = tryOnLook(room, h2.id);
    expect(room).toEqual([skin.id, face.id, h2.id]);
    expect(fittingWorn(room).hat).toBe(h2.ref);
    expect(takeOffLook(room, skin.id)).toEqual([face.id, h2.id]);
    // Trying the same look twice doesn't double it.
    expect(tryOnLook(room, h2.id)).toEqual([skin.id, face.id, h2.id]);
  });

  it('only prices what the player does not own, coins and Slime apart', () => {
    const hat = coinItems('hat')[0];
    const slimeHat = SHOP_ITEMS.find((i) => i.kind === 'face' && i.slime !== undefined)!;
    const room = tryOnLook(tryOnLook([], hat.id), slimeHat.id);
    expect(room).toHaveLength(2);
    expect(total(fitted(room, []))).toEqual({ coins: hat.coins, slime: slimeHat.slime });
    expect(total(fitted(room, [hat.id]))).toEqual({ coins: 0, slime: slimeHat.slime });
  });

  it('checks the wallet, and looks that cannot be bought yet', () => {
    const hat = coinItems('hat')[0];
    const items = fitted([hat.id], []);
    expect(unlockCheck(items, [], { coins: hat.coins!, slime: 0 }).ok).toBe(true);
    const short = unlockCheck(items, [], { coins: hat.coins! - 50, slime: 0 });
    expect(short.ok).toBe(false);
    expect(short.needCoins).toBe(50);
    const gold = SHOP_ITEMS.find((i) => i.requires)!;
    const blocked = unlockCheck([gold], [], { coins: 99999, slime: 99999 });
    expect(blocked.ok).toBe(false);
    expect(blocked.blocked).toEqual([gold]);
    expect(unlockCheck([gold], [gold.requires!], { coins: 99999, slime: 0 }).ok).toBe(true);
  });

  it('shows a cheaper set only when one holds every tried look and costs less', () => {
    const sweet = BUNDLES.find((b) => b.id === 'bundle:sweet')!;
    // Own one of the set: the rest of it, at the same discount, is cheaper than buying the three tried looks.
    const owned = [sweet.items[0]];
    const items = fitted(sweet.items.slice(1), owned);
    const deal = cheaperSet(items, owned);
    expect(deal?.bundle.id).toBe('bundle:sweet');
    expect(deal?.price).toBe(bundlePrice(sweet, owned));
    expect(deal!.saves).toBe(total(items).coins - deal!.price);
    expect(deal!.saves).toBeGreaterThan(0);
    // A look from another set breaks the match.
    const stray = coinItems('hat').find((h) => !sweet.items.includes(h.id))!;
    expect(cheaperSet([...items, stray], owned)).toBeNull();
    // Nothing tried, or a Slime look in the mix: no set.
    expect(cheaperSet([], [])).toBeNull();
    expect(cheaperSet([SHOP_ITEMS.find((i) => i.slime !== undefined && i.kind === 'hat')!], [])).toBeNull();
    // Two of four looks cost more than the set's own share is worth: the set is dearer, so no deal.
    expect(cheaperSet(fitted(sweet.items.slice(0, 2), []), [])).toBeNull();
  });
});

describe('the wish list', () => {
  const ids = coinItems('hat').slice(0, 5).map((i) => i.id);

  it('holds up to three, and says when it is full', () => {
    let list: string[] = [];
    for (const id of ids.slice(0, WISH_MAX)) {
      const next = addWish(list, id);
      expect(next).not.toBeNull();
      list = next!;
    }
    expect(list).toHaveLength(WISH_MAX);
    expect(addWish(list, ids[3])).toBeNull();
    // Already there: nothing changes.
    expect(addWish(list, ids[0])).toEqual(list);
  });

  it('swaps one out for the new look, and drops one', () => {
    const list = ids.slice(0, 3);
    expect(swapWish(list, ids[1], ids[3])).toEqual([ids[0], ids[2], ids[3]]);
    expect(dropWish(list, ids[0])).toEqual([ids[1], ids[2]]);
  });

  it('shows the Slime look closest to done, never a coin look', () => {
    const slimeHats = SHOP_ITEMS.filter((i) => i.kind === 'hat' && i.slime !== undefined).sort((a, b) => a.slime! - b.slime!);
    const [cheap, dear] = [slimeHats[0], slimeHats[slimeHats.length - 1]];
    const coin = coinItems('hat')[0];
    // Only a coin look: nothing to show.
    expect(closestSlimeWish([coin.id], [], 100)).toBeNull();
    // Nearest to done wins, whatever its place in the list.
    const best = closestSlimeWish([dear.id, coin.id, cheap.id], [], 100);
    expect(best?.item.id).toBe(cheap.id);
    expect(best?.toGo).toBe(cheap.slime! - 100);
    // Already affordable: 0 to go. Already owned: skipped.
    expect(closestSlimeWish([cheap.id], [], 99999)?.toGo).toBe(0);
    expect(closestSlimeWish([cheap.id], [cheap.id], 0)).toBeNull();
    expect(closestSlimeWish([], [], 0)).toBeNull();
  });
});

describe('looks spotted on other players', () => {
  it('lists the 15 team looks', () => {
    expect(TEAM_LOOKS).toHaveLength(15);
  });

  it('finds the paid looks a team wears, in order, and ignores the free ones', () => {
    const hat = coinItems('hat')[0];
    const dance = coinItems('dance')[0];
    const team = { name: 'Them', color: 1, hat: hat.ref, skin: 'classic', dance: dance.ref, face: 'classic', emblem: 'x', names: [] };
    expect(shopLooksOn(team)).toEqual([hat.id, dance.id]);
    expect(shopLooksOn({ hat: 'beanie', skin: 'classic' })).toEqual([]);
    expect(shopLooksOn({})).toEqual([]);
  });

  it('keeps the newest first, drops what you own and repeats, and stops at the cap', () => {
    const all = SHOP_ITEMS.filter((i) => canFit(i)).map((i) => i.id);
    const old = all.slice(0, 10);
    const seen = [all[5], all[20], all[21], all[22]];
    const out = mergeSpotted(old, seen, [all[21]]);
    expect(out.slice(0, 3)).toEqual([all[5], all[20], all[22]]);
    expect(new Set(out).size).toBe(out.length);
    expect(out).not.toContain(all[21]);
    expect(out.length).toBeLessThanOrEqual(SPOTTED_MAX);
    expect(mergeSpotted(all.slice(0, 40), [], [])).toHaveLength(SPOTTED_MAX);
    // Ids that are not shop looks are dropped.
    expect(mergeSpotted([], ['nonsense:x'], [])).toEqual([]);
  });
});
