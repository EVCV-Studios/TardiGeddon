// Parachutes and ropes: team looks in the shop. Looks only: they must work exactly the same.
import { describe, expect, it } from 'vitest';
import { Graphics } from 'pixi.js';
import { CHUTES, ROPES } from '../src/render/gear';
import { drawChute } from '../src/render/tardiView';
import { SHOP_ITEMS, canUse } from '../src/shop/catalog';
import { cleanTeam, wearableTeam } from '../server/room';
import { createWorld, hashWorld, tick } from '../src/sim/world';
import { EMPTY_INPUT } from '../src/sim/types';
import { chuteSvg, ropeSvg } from '../src/ui/cosmeticArt';

describe('parachutes and ropes', () => {
  it('are free, earned with Slime, or sold for coins', () => {
    for (const [kind, list] of [['chute', CHUTES], ['rope', ROPES]] as const) {
      const items = SHOP_ITEMS.filter((i) => i.kind === kind);
      expect(items.length).toBe(list.length - 1);
      expect(canUse(kind, 'classic', [])).toBe(true);
      expect(items.some((i) => i.slime)).toBe(true);
      expect(items.filter((i) => i.coins).length).toBeGreaterThan(items.filter((i) => i.slime).length);
    }
  });

  it('online, a look the player hasn’t unlocked is swapped for the free one', () => {
    expect(wearableTeam({ name: 'A', chute: 'jellyfish', rope: 'gold' }, [])).toMatchObject({ chute: 'classic', rope: 'classic' });
    expect(wearableTeam({ name: 'A', chute: 'jellyfish', rope: 'gold' }, ['chute:jellyfish', 'rope:gold'])).toMatchObject({ chute: 'jellyfish', rope: 'gold' });
    expect(cleanTeam({ chute: 'UP', rope: null }, 0)).toMatchObject({ chute: 'classic', rope: 'classic' });
  });

  it('change nothing in how a match plays', () => {
    const teams = (chute?: string, rope?: string) => [
      { name: 'A', color: 0xe04848, cpu: false, chute, rope },
      { name: 'B', color: 0x3a7be0, cpu: false },
    ];
    const a = createWorld({ seed: 11, teams: teams('balloons', 'vine') });
    const b = createWorld({ seed: 11, teams: teams() });
    for (let i = 0; i < 200; i++) {
      tick(a, EMPTY_INPUT, []);
      tick(b, EMPTY_INPUT, []);
    }
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(a.teams[0]).toMatchObject({ chute: 'balloons', rope: 'vine' });
    expect(b.teams[0]).toMatchObject({ chute: 'classic', rope: 'classic' });
  });

  it('every parachute draws above the tardi, each its own way', () => {
    const seen = new Set<string>();
    for (const c of CHUTES) {
      const g = new Graphics();
      drawChute(g, c.id, 0x3a7be0);
      const b = g.getLocalBounds();
      expect(b.maxY, c.id).toBeLessThan(0);
      expect(b.minY, c.id).toBeGreaterThan(-62);
      seen.add(`${g.context.instructions.length}:${b.minX.toFixed(1)},${b.minY.toFixed(1)},${b.maxX.toFixed(1)}`);
    }
    expect(seen.size).toBe(CHUTES.length);
  });

  it('each has its own picture', () => {
    expect(new Set(CHUTES.map((c) => chuteSvg(c.id, 0x3a7be0))).size).toBe(CHUTES.length);
    expect(new Set(ROPES.map((r) => ropeSvg(r.id, 0x3a7be0))).size).toBe(ROPES.length);
    expect(chuteSvg('umbrella', 0x3a7be0)).toContain('#3a7be0');
  });
});
