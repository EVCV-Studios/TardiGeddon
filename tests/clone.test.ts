import { afterEach, describe, expect, it, vi } from 'vitest';
import { deepClone } from '../src/sim/clone';
import { cloneWorld, hashWorld } from '../src/sim/world';
import { makeWorld } from './helpers';

afterEach(() => vi.unstubAllGlobals());

describe('deepClone', () => {
  it('copes without structuredClone (iOS 15.0 to 15.3, old Android WebViews)', () => {
    const s = makeWorld();
    const native = cloneWorld(s);
    vi.stubGlobal('structuredClone', undefined);
    const fallback = cloneWorld(s);
    expect(hashWorld(fallback)).toBe(hashWorld(native));
    expect(hashWorld(fallback)).toBe(hashWorld(s));
    // Independent of the original, terrain included.
    fallback.tardis[0].x += 5;
    fallback.terrain.mask[0] ^= 1;
    expect(hashWorld(s)).toBe(hashWorld(native));
  });

  it('copies numbers that JSON would lose', () => {
    vi.stubGlobal('structuredClone', undefined);
    const c = deepClone({ a: [Infinity, NaN, -0], u: undefined as number | undefined, m: new Uint8Array([1, 2]) });
    expect(c.a[0]).toBe(Infinity);
    expect(Number.isNaN(c.a[1])).toBe(true);
    expect(Object.is(c.a[2], -0)).toBe(true);
    expect([...c.m]).toEqual([1, 2]);
  });
});
