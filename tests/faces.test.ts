// The tardi's face reacts (looks only): each reaction draws differently, and
// phones held sideways get a closer view so the faces can be seen.
import { describe, expect, it } from 'vitest';
import { Graphics } from 'pixi.js';
import { drawFace, type Reaction } from '../src/render/tardiView';
import { baseZoom } from '../src/render/cameraMotion';

const REACTIONS: Reaction[] = ['normal', 'blink', 'aim', 'hurt', 'fall', 'win', 'oops'];

describe('face reactions', () => {
  it('draws every reaction, each one differently', () => {
    const drawn = REACTIONS.map((r) => {
      const g = new Graphics();
      drawFace(g, r);
      const b = g.getLocalBounds();
      return `${g.context.instructions.length}:${[b.minX, b.minY, b.maxX, b.maxY].map((n) => n.toFixed(2)).join(',')}`;
    });
    expect(new Set(drawn).size).toBe(REACTIONS.length);
  });

  it('stays on the head, whatever the reaction (the hit area never changes)', () => {
    for (const r of REACTIONS) {
      const g = new Graphics();
      drawFace(g, r);
      const b = g.getLocalBounds();
      expect(b.minX).toBeGreaterThan(0);
      expect(b.maxX).toBeLessThan(16);
      expect(b.minY).toBeGreaterThan(-11);
      expect(b.maxY).toBeLessThan(5);
    }
  });
});

describe('match zoom', () => {
  it('comes closer on a phone held sideways', () => {
    expect(baseZoom(844, 390)).toBeCloseTo(390 / 480);
    expect(baseZoom(844, 390)).toBeGreaterThan(390 / 600);
  });

  it('is unchanged on bigger screens', () => {
    expect(baseZoom(1920, 1080)).toBeCloseTo(1.8);
    expect(baseZoom(1600, 800)).toBeCloseTo(800 / 600);
    expect(baseZoom(1024, 600)).toBeCloseTo(1);
  });

  it('never jumps as the screen gets taller', () => {
    let last = 0;
    for (let h = 300; h <= 1200; h += 5) {
      const z = baseZoom(4000, h);
      expect(z).toBeGreaterThanOrEqual(last - 1e-9);
      last = z;
    }
  });
});

describe('own goal art', () => {
  it('is our tardi in the team’s own colour, hat and skin', async () => {
    const { oopsSvg } = await import('../src/ui/mascot');
    const { skinById } = await import('../src/render/skins');
    const blue = oopsSvg(0x3a7be0, 'crown', 'microscope');
    expect(blue).toContain('#3a7be0');
    expect(blue).toContain(`#${skinById('microscope').body.toString(16).padStart(6, '0')}`);
    expect(blue).not.toBe(oopsSvg(0x3a7be0, 'beanie', 'microscope'));
  });
});

/** What was drawn, as text (the drawing's numbers, skipping loops back into itself). */
function shapeKey(g: Graphics): string {
  const seen = new WeakSet<object>();
  return JSON.stringify(g.context.instructions, (_k, v: unknown) => {
    if (typeof v === 'number') return Math.round(v * 100) / 100;
    if (v && typeof v === 'object') {
      if (seen.has(v)) return undefined;
      seen.add(v);
    }
    return v;
  });
}

describe('faces (shop looks)', () => {
  it('every face draws each reaction on the head, and its own way', async () => {
    const { FACES } = await import('../src/render/faces');
    const normals = new Set<string>();
    for (const f of FACES) {
      const shapes = new Set<string>();
      for (const r of REACTIONS) {
        const g = new Graphics();
        drawFace(g, r, 'classic', f.id);
        const b = g.getLocalBounds();
        expect(b.minX, `${f.id} ${r}`).toBeGreaterThan(0);
        expect(b.maxX, `${f.id} ${r}`).toBeLessThan(16);
        expect(b.minY, `${f.id} ${r}`).toBeGreaterThan(-11);
        expect(b.maxY, `${f.id} ${r}`).toBeLessThan(5);
        const key = shapeKey(g);
        shapes.add(key);
        if (r === 'normal') normals.add(key);
      }
      // Cool shades don't blink (you can't see it); everything else shows each reaction.
      expect(shapes.size, f.id).toBeGreaterThanOrEqual(f.id === 'shades' ? REACTIONS.length - 1 : REACTIONS.length);
    }
    expect(normals.size).toBe(FACES.length);
  });

  it('are sold for coins or earned with Slime, with free ones for everyone', async () => {
    const { FACES, OOPS_POSES } = await import('../src/render/faces');
    const { SHOP_ITEMS, canUse } = await import('../src/shop/catalog');
    for (const [kind, list] of [['face', FACES], ['oops', OOPS_POSES]] as const) {
      const items = SHOP_ITEMS.filter((i) => i.kind === kind);
      for (const i of items) {
        expect(list.some((l) => l.id === i.ref), i.id).toBe(true);
        expect(!!i.coins !== !!i.slime, i.id).toBe(true);
      }
      expect(canUse(kind, 'classic', [])).toBe(true);
      expect(list.length - items.length).toBeGreaterThanOrEqual(1);
    }
    expect(canUse('face', 'sleepy', [])).toBe(true);
    expect(SHOP_ITEMS.some((i) => i.kind === 'face' && i.slime)).toBe(true);
  });

  it('online, a face or pose the player hasn’t unlocked is swapped for the free one', async () => {
    const { wearableTeam, cleanTeam } = await import('../server/room');
    expect(wearableTeam({ name: 'A', face: 'shades', oops: 'flag' }, []).face).toBe('classic');
    expect(wearableTeam({ name: 'A', face: 'shades', oops: 'flag' }, []).oops).toBe('classic');
    expect(wearableTeam({ name: 'A', face: 'shades', oops: 'flag' }, ['face:shades', 'oops:flag'])).toMatchObject({ face: 'shades', oops: 'flag' });
    expect(wearableTeam({ name: 'A', face: 'sleepy' }, []).face).toBe('sleepy');
    expect(cleanTeam({ face: '<b>' }, 0).face).toBe('classic');
  });

  it('every own-goal pose draws differently, in the team’s looks', async () => {
    const { OOPS_POSES } = await import('../src/render/faces');
    const { oopsSvg } = await import('../src/ui/mascot');
    const art = OOPS_POSES.map((p) => oopsSvg(0x3a7be0, 'crown', 'classic', p.id));
    expect(new Set(art).size).toBe(OOPS_POSES.length);
    for (const a of art) expect(a).toContain('#3a7be0');
  });

  it('changes nothing in how a match plays', async () => {
    const { createWorld, hashWorld } = await import('../src/sim/world');
    const team = (face?: string, oops?: string) => [
      { name: 'A', color: 0xe04848, cpu: false, face, oops },
      { name: 'B', color: 0x3a7be0, cpu: false },
    ];
    expect(hashWorld(createWorld({ seed: 7, teams: team('shades', 'flag') }))).toBe(hashWorld(createWorld({ seed: 7, teams: team() })));
    expect(createWorld({ seed: 7, teams: team('derp') }).teams[0].face).toBe('derp');
    expect(createWorld({ seed: 7, teams: team() }).teams[0].oops).toBe('classic');
  });
});
