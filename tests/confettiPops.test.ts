// Victory confetti and last pops: team looks in the shop (looks only).
import { describe, expect, it } from 'vitest';
import { PARTIES, POPS } from '../src/render/finales';
import { SHOP_ITEMS, canUse } from '../src/shop/catalog';
import { cleanTeam, wearableTeam } from '../server/room';
import { createWorld, hashWorld } from '../src/sim/world';
import { partySvg, popSvg } from '../src/ui/cosmeticArt';

describe('victory confetti and last pops', () => {
  it('are free, earned with Slime, or sold for coins', () => {
    for (const [kind, list] of [['party', PARTIES], ['pop', POPS]] as const) {
      const items = SHOP_ITEMS.filter((i) => i.kind === kind);
      expect(items.length).toBe(list.length - 1);
      expect(canUse(kind, 'classic', [])).toBe(true);
      expect(items.some((i) => i.slime)).toBe(true);
      expect(items.filter((i) => i.coins).length).toBeGreaterThan(items.filter((i) => i.slime).length);
    }
  });

  it('online, a look the player hasn’t unlocked is swapped for the free one', () => {
    expect(wearableTeam({ name: 'A', party: 'tardis', pop: 'ghost' }, [])).toMatchObject({ party: 'classic', pop: 'classic' });
    expect(wearableTeam({ name: 'A', party: 'tardis', pop: 'ghost' }, ['party:tardis', 'pop:ghost'])).toMatchObject({ party: 'tardis', pop: 'ghost' });
    expect(cleanTeam({ party: 'x y', pop: 7 }, 0)).toMatchObject({ party: 'classic', pop: 'classic' });
  });

  it('change nothing in how a match plays', () => {
    const teams = (party?: string, pop?: string) => [
      { name: 'A', color: 0xe04848, cpu: false, party, pop },
      { name: 'B', color: 0x3a7be0, cpu: false },
    ];
    const looks = createWorld({ seed: 9, teams: teams('hearts', 'stars') });
    expect(hashWorld(looks)).toBe(hashWorld(createWorld({ seed: 9, teams: teams() })));
    expect(looks.teams[0]).toMatchObject({ party: 'hearts', pop: 'stars' });
    expect(createWorld({ seed: 9, teams: teams() }).teams[0]).toMatchObject({ party: 'classic', pop: 'classic' });
  });

  it('each has its own picture, in the team’s colour', () => {
    expect(new Set(PARTIES.map((p) => partySvg(p.id, 0x3a7be0))).size).toBe(PARTIES.length);
    expect(new Set(POPS.map((p) => popSvg(p.id, 0x3a7be0))).size).toBe(POPS.length);
    expect(partySvg('classic', 0x3a7be0)).toContain('#3a7be0');
    expect(popSvg('classic', 0x3a7be0)).toContain('#3a7be0');
  });
});
