import { describe, expect, it } from 'vitest';
import { FEATURE_ORDER, FEATURED_ONE_IN, MapDeck, ROTATION_EPOCH, dailyMap, featuredMap, mapLeftRandom, nextFeatureChange, type DeckStore } from '../src/maps/rotation';
import { MAP_STYLES } from '../src/sim/terrain/generate';
import { challengeSeed, challengeWorld } from '../src/challenge/daily';
import { createRng, rngFloat } from '../src/sim/math/prng';

const DAY = 86400000;
/** A steady, repeatable stand-in for Math.random. */
const dice = (seed: number) => {
  const r = createRng(seed);
  return () => rngFloat(r);
};

describe('map of the week', () => {
  it('features every map, a week each, changing on Mondays (UTC)', () => {
    expect([...FEATURE_ORDER].sort()).toEqual(MAP_STYLES.map((m) => m.id).sort());
    expect(new Date(ROTATION_EPOCH).getUTCDay()).toBe(1);
    const seen: string[] = [];
    for (let w = 0; w < FEATURE_ORDER.length; w++) {
      const monday = ROTATION_EPOCH + w * 7 * DAY;
      seen.push(featuredMap(monday));
      // The same all week, to the last millisecond of Sunday.
      expect(featuredMap(monday + 7 * DAY - 1)).toBe(featuredMap(monday));
      expect(nextFeatureChange(monday + 3 * DAY)).toBe(monday + 7 * DAY);
    }
    expect(new Set(seen).size).toBe(MAP_STYLES.length);
    // Round and round, and before the start too.
    expect(featuredMap(ROTATION_EPOCH + FEATURE_ORDER.length * 7 * DAY)).toBe(FEATURE_ORDER[0]);
    expect(featuredMap(ROTATION_EPOCH - 1)).toBe(FEATURE_ORDER[FEATURE_ORDER.length - 1]);
  });
});

describe('the map deck', () => {
  const now = ROTATION_EPOCH + 2 * DAY;

  it('never gives the same map twice in a row', () => {
    for (let seed = 1; seed < 40; seed++) {
      const deck = new MapDeck(null, dice(seed));
      let last = '';
      for (let i = 0; i < 200; i++) {
        const m = deck.next(now + i * DAY);
        expect(m).not.toBe(last);
        last = m;
      }
    }
  });

  it('brings every map round within two rounds, the map of the week more often', () => {
    const deck = new MapDeck(null, dice(7));
    const counts = new Map<string, number>();
    const N = 3000;
    for (let i = 0; i < N; i++) {
      const m = deck.next(now);
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    expect(counts.size).toBe(MAP_STYLES.length);
    const week = featuredMap(now);
    // Featured about one match in four (it can't follow itself), far more than any other map.
    expect(counts.get(week)! / N).toBeGreaterThan(1 / FEATURED_ONE_IN - 0.1); // about a quarter: never twice running
    for (const [m, n] of counts) if (m !== week) expect(n).toBeLessThan(counts.get(week)! / 2);
    // No map left out for long: in any run of 2 rounds every map shows up.
    const fresh = new MapDeck(null, dice(9));
    const run = Array.from({ length: 2 * MAP_STYLES.length + 6 }, () => fresh.next(now));
    expect(new Set(run).size).toBe(MAP_STYLES.length);
  });

  it('keeps its place on the device between matches, and survives a broken save', () => {
    let saved: string | null = null;
    const store: DeckStore = { load: () => saved, save: (v) => (saved = v) };
    const a = new MapDeck(store, dice(3));
    const first = a.next(now);
    const b = new MapDeck(store, dice(4));
    expect(b.next(now)).not.toBe(first);
    saved = '{not json';
    expect(MAP_STYLES.map((m) => m.id)).toContain(new MapDeck(store, dice(5)).next(now));
  });

  it('is only used when the rules leave the map random', () => {
    expect(mapLeftRandom({})).toBe(true);
    expect(mapLeftRandom({ mapStyle: 'random' })).toBe(true);
    expect(mapLeftRandom({ mapStyle: 'canyon' })).toBe(false);
    expect(mapLeftRandom({ customMap: 'abc' })).toBe(false);
    expect(mapLeftRandom({ race: true })).toBe(false);
  });
});

describe('the Daily challenge map', () => {
  it('keeps the old order before the rotation starts, then is the map of the week', () => {
    const before = '2026-12-10';
    const old = MAP_STYLES[(challengeSeed(before, 'targets') >>> 0) % 7].id;
    expect(dailyMap(before, challengeSeed(before, 'targets'))).toBe(old);
    for (const day of ['2026-12-14', '2026-12-17', '2026-12-20', '2027-03-01']) {
      expect(dailyMap(day, challengeSeed(day, 'targets'))).toBe(featuredMap(Date.parse(day + 'T00:00:00Z')));
    }
    const w = challengeWorld('targets', '2026-12-15', { name: 'Me', color: 1, cpu: false });
    expect(w.scheme?.mapStyle).toBe(featuredMap(Date.parse('2026-12-15T00:00:00Z')));
  });
});
