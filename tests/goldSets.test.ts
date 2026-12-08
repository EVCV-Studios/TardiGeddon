// Gold versions (upgrades of a plain look) and team sets (whole team looks at a discount).
import { describe, expect, it } from 'vitest';
import { Graphics } from 'pixi.js';
import { GOLD_HATS, HATS, drawHatPixi, goldHatId, hatSvg, isGoldHat } from '../src/render/hats';
import { BUNDLES, SHOP_ITEMS, bundleValue, canBuy, canUse, giftable, shopItem } from '../src/shop/catalog';
import { cleanTeam, wearableTeam } from '../server/room';

describe('gold hats', () => {
  it('each follows its plain hat, costs more, and needs it first', () => {
    for (const [base] of GOLD_HATS) {
      const plain = shopItem(`hat:${base}`)!;
      const gold = shopItem(`hat:${goldHatId(base)}`)!;
      expect(gold, base).toBeDefined();
      expect(gold.requires).toBe(plain.id);
      expect(gold.coins!).toBeGreaterThan(plain.coins!);
      expect(gold.slime).toBeUndefined();
      expect(SHOP_ITEMS.indexOf(gold)).toBe(SHOP_ITEMS.indexOf(plain) + 1);
      expect(HATS.findIndex((h) => h.id === gold.ref)).toBe(HATS.findIndex((h) => h.id === base) + 1);
      expect(canBuy(gold, [])).toBe(false);
      expect(canBuy(gold, [plain.id])).toBe(true);
      expect(canUse('hat', gold.ref, [plain.id])).toBe(false);
      expect(giftable(gold.id)).toBeUndefined();
      expect(isGoldHat(gold.ref)).toBe(true);
      expect(gold.ref).toMatch(/^[a-z]{1,16}$/); // passes the online team checks
    }
    expect(isGoldHat('wizard')).toBe(false);
  });

  it('look like their plain hat cast in gold, with sparkles', () => {
    for (const [base] of GOLD_HATS) {
      const svg = hatSvg(goldHatId(base), 0x3a7be0, 0, 0, 10);
      expect(svg).not.toBe(hatSvg(base, 0x3a7be0, 0, 0, 10));
      expect(svg).toContain('#ffd84a');
      expect(svg).not.toContain('#3a7be0'); // no team colour left
      const g = new Graphics();
      drawHatPixi(g, goldHatId(base), 0x3a7be0, 0, 0, 4);
      expect(g.getLocalBounds().width).toBeGreaterThan(0);
    }
  });

  it('online, a gold hat the player hasn’t unlocked is swapped for the beanie', () => {
    expect(wearableTeam({ name: 'A', hat: 'goldwizard' }, ['hat:wizard'])).toMatchObject({ hat: 'beanie' });
    expect(wearableTeam({ name: 'A', hat: 'goldwizard' }, ['hat:goldwizard'])).toMatchObject({ hat: 'goldwizard' });
    expect(cleanTeam({ hat: 'goldwizard' }, 0).hat).toBe('goldwizard');
  });
});

describe('team sets', () => {
  it('bundle at least five looks of different kinds at about 20% off', () => {
    const sets = BUNDLES.filter((b) => b.id.endsWith('set'));
    expect(sets.length).toBeGreaterThanOrEqual(5);
    for (const b of sets) {
      const kinds = b.items.map((id) => shopItem(id)!.kind);
      expect(new Set(kinds).size, b.id).toBe(kinds.length);
      expect(kinds.length).toBeGreaterThanOrEqual(5);
      expect(kinds).toContain('hat');
      const off = 1 - b.coins / bundleValue(b);
      expect(off, b.id).toBeGreaterThan(0.18);
      expect(off, b.id).toBeLessThan(0.23);
      for (const id of b.items) expect(shopItem(id)!.requires, id).toBeUndefined();
    }
  });
});
