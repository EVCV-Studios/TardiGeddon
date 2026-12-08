// Shot trails and name tags: team looks in the shop. Looks only: they must work exactly the same.
import { describe, expect, it } from 'vitest';
import { Graphics } from 'pixi.js';
import { TAGS, TRAILS } from '../src/render/gear';
import { drawTag, tagText } from '../src/render/tardiView';
import { SHOP_ITEMS, canUse } from '../src/shop/catalog';
import { cleanTeam, wearableTeam } from '../server/room';
import { createWorld, hashWorld, tick } from '../src/sim/world';
import { EMPTY_INPUT } from '../src/sim/types';
import { tagSvg, trailSvg } from '../src/ui/cosmeticArt';

describe('shot trails and name tags', () => {
  it('are free, earned with Slime, or sold for coins', () => {
    for (const [kind, list] of [['trail', TRAILS], ['tag', TAGS]] as const) {
      const items = SHOP_ITEMS.filter((i) => i.kind === kind);
      expect(items.length).toBe(list.length - 1);
      expect(canUse(kind, 'classic', [])).toBe(true);
      expect(items.some((i) => i.slime)).toBe(true);
      expect(items.filter((i) => i.coins).length).toBeGreaterThan(items.filter((i) => i.slime).length);
    }
  });

  it('online, a look the player hasn’t unlocked is swapped for the free one', () => {
    expect(wearableTeam({ name: 'A', trail: 'comet', tag: 'gold' }, [])).toMatchObject({ trail: 'classic', tag: 'classic' });
    expect(wearableTeam({ name: 'A', trail: 'comet', tag: 'gold' }, ['trail:comet', 'tag:gold'])).toMatchObject({ trail: 'comet', tag: 'gold' });
    expect(cleanTeam({ trail: 'UP', tag: 3 }, 0)).toMatchObject({ trail: 'classic', tag: 'classic' });
  });

  it('change nothing in how a match plays', () => {
    const teams = (trail?: string, tag?: string) => [
      { name: 'A', color: 0xe04848, cpu: false, trail, tag },
      { name: 'B', color: 0x3a7be0, cpu: false },
    ];
    const a = createWorld({ seed: 12, teams: teams('comet', 'neon') });
    const b = createWorld({ seed: 12, teams: teams() });
    for (let i = 0; i < 200; i++) {
      tick(a, EMPTY_INPUT, []);
      tick(b, EMPTY_INPUT, []);
    }
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(a.teams[0]).toMatchObject({ trail: 'comet', tag: 'neon' });
    expect(b.teams[0]).toMatchObject({ trail: 'classic', tag: 'classic' });
  });

  it('every name tag plate sits round the name, and plain has none', () => {
    const seen = new Set<string>();
    for (const tg of TAGS) {
      const g = new Graphics();
      drawTag(g, tg.id, 50, 14, 0x3a7be0);
      if (tg.id === 'classic') {
        expect(g.context.instructions.length).toBe(0);
        continue;
      }
      const b = g.getLocalBounds();
      expect(b.minX, tg.id).toBeLessThan(-25);
      expect(b.maxX, tg.id).toBeGreaterThan(25);
      expect(b.minY, tg.id).toBeLessThan(-14);
      expect(b.maxY, tg.id).toBeLessThan(10);
      seen.add(`${g.context.instructions.length}:${b.minX.toFixed(1)},${b.minY.toFixed(1)},${b.maxY.toFixed(1)}`);
    }
    expect(seen.size).toBe(TAGS.length - 1);
    // Every style keeps a dark edge or dark letters on a light plate, so names stay readable.
    for (const tg of TAGS) expect(tagText(tg.id, 0x3a7be0).width, tg.id).toBeGreaterThanOrEqual(2);
  });

  it('each has its own picture', () => {
    expect(new Set(TRAILS.map((r) => trailSvg(r.id, 0x3a7be0))).size).toBe(TRAILS.length);
    expect(new Set(TAGS.map((r) => tagSvg(r.id, 0x3a7be0))).size).toBe(TAGS.length);
    expect(trailSvg('classic', 0x3a7be0)).toContain('#3a7be0');
  });
});
