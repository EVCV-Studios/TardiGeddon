// HUD themes: the look of your own match buttons. Only you see them; nothing in the match changes.
import { describe, expect, it } from 'vitest';
import { HUD_THEMES, hudThemeById } from '../src/ui/hudThemes';
import { SHOP_ITEMS, canUse } from '../src/shop/catalog';
import { hudSvg } from '../src/ui/cosmeticArt';

describe('HUD themes', () => {
  it('Paper is free, one is earned with Slime, the rest are for coins', () => {
    const items = SHOP_ITEMS.filter((i) => i.kind === 'hud');
    expect(items.length).toBe(HUD_THEMES.length - 1);
    expect(canUse('hud', 'classic', [])).toBe(true);
    expect(items.filter((i) => i.slime).map((i) => i.ref)).toEqual(['moss']);
    for (const h of HUD_THEMES) if (h.id !== 'classic') expect(items.some((i) => i.ref === h.id), h.id).toBe(true);
    expect(canUse('hud', 'gold', [])).toBe(false);
    expect(canUse('hud', 'gold', ['hud:gold'])).toBe(true);
  });

  it('every theme gives its buttons a face, an edge and readable words', () => {
    for (const h of HUD_THEMES.filter((x) => x.id !== 'classic')) {
      expect(h.face, h.id).not.toBe('');
      expect(h.edge, h.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(h.text, h.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(h.text, h.id).not.toBe(h.face);
    }
    expect(hudThemeById('nope').id).toBe('classic');
  });

  it('each has its own picture', () => {
    expect(new Set(HUD_THEMES.map((h) => hudSvg(h.id))).size).toBe(HUD_THEMES.length);
    expect(hudSvg('gold')).toContain('linearGradient');
  });
});
