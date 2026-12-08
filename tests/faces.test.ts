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
