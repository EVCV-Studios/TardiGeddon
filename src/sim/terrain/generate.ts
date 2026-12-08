// Seeded island/cavern map generator using value noise (basic arithmetic only).

import { createRng, rngFloat, rngInt, type RngState } from '../math/prng';
import { createTerrain, type Terrain } from './terrain';

function lattice1D(rng: RngState, length: number, spacing: number): Float64Array {
  const n = Math.ceil(length / spacing) + 2;
  const a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = rngFloat(rng);
  return a;
}

function smooth(f: number): number {
  return f * f * (3 - 2 * f);
}

function sample1D(a: Float64Array, x: number, spacing: number): number {
  const fx = x / spacing;
  const i = Math.floor(fx);
  const s = smooth(fx - i);
  return a[i] + (a[i + 1] - a[i]) * s;
}

interface Lattice2D {
  cols: number;
  v: Float64Array;
  spacing: number;
}

function lattice2D(rng: RngState, w: number, h: number, spacing: number): Lattice2D {
  const cols = Math.ceil(w / spacing) + 2;
  const rows = Math.ceil(h / spacing) + 2;
  const v = new Float64Array(cols * rows);
  for (let i = 0; i < v.length; i++) v[i] = rngFloat(rng);
  return { cols, v, spacing };
}

function sample2D(l: Lattice2D, x: number, y: number): number {
  const fx = x / l.spacing;
  const fy = y / l.spacing;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const sx = smooth(fx - ix);
  const sy = smooth(fy - iy);
  const i = iy * l.cols + ix;
  const a = l.v[i] + (l.v[i + 1] - l.v[i]) * sx;
  const b = l.v[i + l.cols] + (l.v[i + l.cols + 1] - l.v[i + l.cols]) * sx;
  return a + (b - a) * sy;
}

/**
 * Map styles ("realms"). Every match picks one at random unless the rules
 * name one. All keep the same map size and leave wide enough ledges to stand
 * on, so they play as well on a phone as on a big screen.
 */
export const MAP_STYLES = [
  { id: 'islands', name: 'Twin Isles', blurb: 'The classic: a couple of big islands over the water.' },
  { id: 'mainland', name: 'Mainland', blurb: 'One long stretch of rolling hills, with caves to hide in.' },
  { id: 'archipelago', name: 'Archipelago', blurb: 'Lots of little islands. Mind the gaps.' },
  { id: 'sky', name: 'Sky Realms', blurb: 'Realms on realms: floating islands stacked over a low shore.' },
  { id: 'caverns', name: 'Caverns', blurb: 'A great hollow hill, riddled with tunnels.' },
  { id: 'canyon', name: 'Canyon', blurb: 'High cliffs either side of a deep valley, with a bridge of rock.' },
  { id: 'spires', name: 'Spires', blurb: 'Tall rock towers rising from the sea.' },
  { id: 'volcano', name: 'Volcano', blurb: 'One great mountain with a crater on top and lava tubes inside.' },
  { id: 'terraces', name: 'Terraces', blurb: 'Flat steps climbing to a high plateau in the middle.' },
  { id: 'bridges', name: 'Bridges', blurb: 'Rock pillars joined by thin bridges over the sea. Blow one up.' },
  { id: 'crater', name: 'Crater', blurb: 'A wide bowl between two high rims.' },
] as const;

/**
 * The seven styles a random match picked from before the rotation (maps/rotation.ts)
 * chose maps. A world whose rules leave the map random still picks from these by
 * its seed, so old replays and links rebuild the same map.
 */
const SEED_STYLES = MAP_STYLES.slice(0, 7);

export type MapStyle = (typeof MAP_STYLES)[number]['id'];

export function isMapStyle(id: unknown): id is MapStyle {
  return typeof id === 'string' && MAP_STYLES.some((m) => m.id === id);
}

export function mapStyleName(id: string): string {
  if (id === 'custom') return 'Custom map';
  return MAP_STYLES.find((m) => m.id === id)?.name ?? MAP_STYLES[0].name;
}

/** The style a match with this seed gets when the rules leave it random. */
export function randomMapStyle(seed: number): MapStyle {
  const rng = createRng(seed ^ 0x7ea1);
  return SEED_STYLES[rngInt(rng, 0, SEED_STYLES.length - 1)].id;
}

export interface MapOptions {
  w: number;
  h: number;
  waterY: number;
  seed: number;
  /** Add a rocky ceiling across the top (Rope Race courses). */
  ceiling?: boolean;
  /** Which kind of land (default: the classic islands). */
  style?: MapStyle;
}

export function generateMap(o: MapOptions): Terrain {
  const rng = createRng(o.seed);
  const t = createTerrain(o.w, o.h);
  const style = o.style ?? 'islands';
  if (o.ceiling) {
    raceCourse(o, t, rng);
    return t;
  }
  if (style === 'islands') islands(o, t, rng);
  else {
    LAND[style](o, t, rng);
    // Now and then a few small floating isles drift over other realms too.
    if (style !== 'sky' && style !== 'caverns' && style !== 'bridges' && rngFloat(rng) < 0.35) floatingTier(o, t, rng, o.h * 0.22, 1, 3);
  }
  return t;
}

/**
 * A Rope Race course: a long cave. Gently rolling ground broken by pits down
 * to the water, under a bumpy roof that's never more than ROOF_GAP (plus a
 * little) above it, so from anywhere on the course the Silk Rope (ROPE_MAX,
 * 320) catches it ahead of you, and stretches that make each course its own.
 * Wide flat ground at the start and the flag, and a wall at each end.
 *
 * Every course has its own difficulty (more and wider pits, more of the hard
 * stretches) and may climb or drop from start to flag. Some stretches give a
 * choice of route: over or under a band of floating rocks.
 */
function raceCourse(o: MapOptions, t: Terrain, rng: RngState): void {
  const big = lattice1D(rng, o.w, 400);
  const small = lattice1D(rng, o.w, 60);
  const bumps = lattice1D(rng, o.w, 50);
  /** 0 easy, 1 medium, 2 hard. */
  const hard = rngInt(rng, 0, 2);
  /** Climbs (+) or drops (-) this much from start to flag. */
  const tilt = (rngFloat(rng) - 0.5) * (120 + 90 * hard);
  const base = o.h * 0.62;
  const end = o.w - MARGIN;
  // Where the ground is: a start pad, then pits and platforms, then the finish pad.
  const ground = new Uint8Array(o.w);
  let x = MARGIN + RACE_PAD;
  ground.fill(1, MARGIN, x);
  while (x < end - RACE_PAD) {
    x += rngFloat(rng) < 0.15 + 0.12 * hard ? rngInt(rng, 200, 250 + 20 * hard) : rngInt(rng, 90, 190); // a pit, now and then a wide one
    let to = Math.min(x + rngInt(rng, 130 - 20 * hard, 320 - 60 * hard), end);
    if (to > end - RACE_PAD - 90) to = end; // no room for another pit: run on to the finish
    ground.fill(1, Math.min(x, end), to);
    x = to;
  }
  ground.fill(1, end - RACE_PAD, end);
  // The ground's height: rolling, flattened at the pads, climbing or dropping along the way.
  const flat = (x: number): number => smooth(Math.max(0, Math.min(1, Math.min(x - MARGIN - RACE_PAD, end - RACE_PAD - x) / 200)));
  const along = (x: number): number => Math.max(0, Math.min(1, (x - MARGIN) / (end - MARGIN))) - 0.5;
  const height = (x: number): number => base - tilt * along(x) + (sample1D(big, x, 400) - 0.5) * 160 * flat(x);
  for (let x = MARGIN; x < end; x++) {
    if (ground[x]) fillDown(o, t, x, height(x) + (sample1D(small, x, 60) - 0.5) * 24 * flat(x), null, 1);
  }
  // Stretches with a twist, a different mix on every course: skylights (no
  // roof: fly across), high vaults where the rope only just reaches, low
  // squeezes, the odd stalactite, plain stretches, and (more on harder
  // courses) a gauntlet of stalactites under a high roof, and a split: a band
  // of floating rocks to go over or under. Each is short enough that the
  // rope always catches something nearby.
  const lift = new Float64Array(o.w); // raises (+) or lowers (-) the roof
  const open = new Uint8Array(o.w);
  /** Rock drawn after the roof: [x0, x1, top(x), bottom(x)]. */
  const extra: { x0: number; x1: number; top: (x: number) => number; bottom: (x: number) => number }[] = [];
  for (let fx = MARGIN + RACE_PAD + 80; ; ) {
    fx += rngInt(rng, 60, 260 - 50 * hard);
    // Easy courses mostly get the first kinds; harder ones more of the last.
    const kind = Math.min(6, rngInt(rng, 0, 4 + hard));
    const w = kind === 0 ? rngInt(rng, 100, 200) : kind === 3 ? rngInt(rng, 30, 50) : kind >= 5 ? rngInt(rng, 300, 480) : rngInt(rng, 160, 320);
    if (fx + w > end - RACE_PAD - 80) break;
    for (let x = fx; x < fx + w; x++) {
      const ease = smooth(Math.min(1, Math.min(x - fx, fx + w - x) / 30));
      if (kind === 0) open[x] = 1;
      else if (kind === 1) lift[x] = 55 * ease;
      else if (kind === 2) lift[x] = -90 * ease;
      else if (kind === 3) lift[x] = -70 * smooth(1 - Math.abs((2 * (x - fx)) / w - 1));
      else if (kind >= 5) lift[x] = 170 * ease; // a high roof: out of reach from the ground
    }
    if (kind === 5) {
      // Gauntlet: stalactites to swing from, one to the next.
      for (let sx = fx + 40; sx < fx + w - 40; sx += rngInt(rng, 95, 135)) {
        const half = rngInt(rng, 9, 15);
        const tip = height(sx) - ROOF_GAP + rngInt(rng, -10, 30);
        const cx = sx;
        extra.push({ x0: sx - half, x1: sx + half, top: () => 0, bottom: (x) => tip - Math.abs(x - cx) * ((tip - (height(cx) - ROOF_GAP - 170)) / half) * 0.9 });
      }
    } else if (kind === 6) {
      // Split: floating rocks halfway up: over them (roomy) or under them (tight, by the pits).
      for (let rx = fx + 30; rx < fx + w - 60; ) {
        const rw = rngInt(rng, 70, 120);
        const mid = height(rx + rw / 2) - ROOF_GAP + 20 + rngInt(rng, -15, 15);
        const x0 = rx;
        const x1 = Math.min(rx + rw, fx + w - 30);
        extra.push({
          x0,
          x1,
          top: (x) => mid - 10 * smooth(1 - Math.abs((2 * (x - x0)) / (x1 - x0) - 1)),
          bottom: (x) => mid + 6 + 22 * smooth(1 - Math.abs((2 * (x - x0)) / (x1 - x0) - 1)),
        });
        rx = x1 + rngInt(rng, 50, 95);
      }
    }
    fx += w;
  }
  // The roof.
  for (let x = 0; x < o.w; x++) {
    let bottom = height(Math.max(MARGIN, Math.min(end - 1, x))) - ROOF_GAP - lift[x] + (sample1D(bumps, x, 50) - 0.5) * 40;
    if (open[x]) bottom = 0;
    // Rock walls close the cave at both ends: no flying off past the flag.
    if (x < MARGIN + 10 || x >= end - 10) bottom = o.h;
    for (let y = 0; y < Math.floor(bottom); y++) t.mask[y * o.w + x] = 1;
  }
  for (const r of extra) {
    for (let x = Math.max(0, Math.floor(r.x0)); x < Math.min(o.w, r.x1); x++) {
      for (let y = Math.max(0, Math.floor(r.top(x))); y < Math.min(o.waterY - 40, r.bottom(x)); y++) t.mask[y * o.w + x] = 1;
    }
  }
}

/** Rope Race roof: about this far above the ground under it. */
const ROOF_GAP = 230;
/** Rope Race: the flat ground at the start and the flag. */
const RACE_PAD = 220;

/** Land never touches the map's sides, so tardis can fall off them. */
const MARGIN = 60;

function islands(o: MapOptions, t: Terrain, rng: RngState): void {
  const big = lattice1D(rng, o.w, 420);
  const mid = lattice1D(rng, o.w, 130);
  const small = lattice1D(rng, o.w, 36);
  const isl = lattice1D(rng, o.w, 300);
  const caves = lattice2D(rng, o.w, o.h, 70);

  for (let x = MARGIN; x < o.w - MARGIN; x++) {
    const v = sample1D(isl, x, 300);
    if (v < 0.3) continue; // gap between islands
    // Taper island and map edges into slopes rather than sheer cliffs.
    const fromSide = Math.min(x - MARGIN, o.w - MARGIN - x) / 220;
    const e = Math.min(1, (v - 0.3) / 0.3, fromSide);
    const edge = smooth(e);
    const top =
      o.h * 0.3 +
      sample1D(big, x, 420) * 300 +
      sample1D(mid, x, 130) * 110 +
      sample1D(small, x, 36) * 24 +
      (1 - edge) * (o.waterY - o.h * 0.3);
    fillDown(o, t, x, top, caves, 0.7);
  }
}

/** Solid from `top` to the bottom of the map, less any caves deeper than 40px. */
function fillDown(o: MapOptions, t: Terrain, x: number, top: number, caves: Lattice2D | null, caveAbove: number): void {
  for (let y = Math.max(0, Math.floor(top)); y < o.h; y++) {
    if (caves && y - top > 40 && y < o.waterY - 30 && sample2D(caves, x, y) > caveAbove) continue;
    t.mask[y * o.w + x] = 1;
  }
}

/** How far into the land from the map's sides, 0..1 over `ramp` px. */
function sideRamp(o: MapOptions, x: number, ramp: number): number {
  return smooth(Math.max(0, Math.min(1, Math.min(x - MARGIN, o.w - MARGIN - x) / ramp)));
}

/** Raise land from the water by `e` (0 = under water, 1 = full height). */
function lift(o: MapOptions, top: number, e: number): number {
  return top + (1 - e) * (o.waterY + 20 - top);
}

type LandFn = (o: MapOptions, t: Terrain, rng: RngState) => void;

const FIRST_LAND: Record<'mainland' | 'archipelago' | 'sky' | 'caverns' | 'canyon' | 'spires', LandFn> = {
  mainland(o, t, rng) {
    const big = lattice1D(rng, o.w, 500);
    const mid = lattice1D(rng, o.w, 160);
    const small = lattice1D(rng, o.w, 40);
    const caves = lattice2D(rng, o.w, o.h, 80);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const top = o.h * 0.38 + sample1D(big, x, 500) * 260 + sample1D(mid, x, 160) * 90 + sample1D(small, x, 40) * 20;
      fillDown(o, t, x, lift(o, top, sideRamp(o, x, 260)), caves, 0.72);
    }
  },
  archipelago(o, t, rng) {
    const mid = lattice1D(rng, o.w, 140);
    const small = lattice1D(rng, o.w, 36);
    const isl = lattice1D(rng, o.w, 150);
    const caves = lattice2D(rng, o.w, o.h, 60);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const v = sample1D(isl, x, 150);
      if (v < 0.42) continue;
      const e = smooth(Math.min(1, (v - 0.42) / 0.22)) * sideRamp(o, x, 120);
      const top = o.h * 0.48 + sample1D(mid, x, 140) * 160 + sample1D(small, x, 36) * 22;
      fillDown(o, t, x, lift(o, top, e), caves, 0.74);
    }
  },
  sky(o, t, rng) {
    // A low, broken shore near the water...
    const isl = lattice1D(rng, o.w, 220);
    const small = lattice1D(rng, o.w, 40);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const v = sample1D(isl, x, 220);
      if (v < 0.35) continue;
      const e = smooth(Math.min(1, (v - 0.35) / 0.25)) * sideRamp(o, x, 120);
      fillDown(o, t, x, lift(o, o.waterY - 150 + sample1D(small, x, 40) * 40, e), null, 1);
    }
    // ...and two tiers of floating realms above it.
    floatingTier(o, t, rng, o.h * 0.56, 2, 4);
    floatingTier(o, t, rng, o.h * 0.3, 2, 4);
  },
  caverns(o, t, rng) {
    const big = lattice1D(rng, o.w, 400);
    const small = lattice1D(rng, o.w, 40);
    const caves = lattice2D(rng, o.w, o.h, 95);
    const fine = lattice2D(rng, o.w, o.h, 40);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const top = o.h * 0.2 + sample1D(big, x, 400) * 160 + sample1D(small, x, 40) * 18;
      const surface = lift(o, top, sideRamp(o, x, 200));
      for (let y = Math.max(0, Math.floor(surface)); y < o.h; y++) {
        // Wide tunnels: big noise, roughened by finer noise, with a thick crust on top.
        const n = sample2D(caves, x, y) * 0.8 + sample2D(fine, x, y) * 0.2;
        if (y - surface > 50 && y < o.waterY - 20 && n > 0.56) continue;
        t.mask[y * o.w + x] = 1;
      }
    }
  },
  canyon(o, t, rng) {
    const mid = lattice1D(rng, o.w, 150);
    const small = lattice1D(rng, o.w, 36);
    const caves = lattice2D(rng, o.w, o.h, 70);
    const centre = o.w * (0.4 + rngFloat(rng) * 0.2);
    const half = o.w / 2;
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      // 0 in the valley floor, 1 up on the cliffs.
      const v = smooth(Math.max(0, Math.min(1, (Math.abs(x - centre) / half - 0.12) / 0.3)));
      const top = o.h * 0.22 + (1 - v) * o.h * 0.45 + sample1D(mid, x, 150) * 70 + sample1D(small, x, 36) * 20;
      fillDown(o, t, x, lift(o, top, sideRamp(o, x, 160)), caves, 0.72);
    }
    // A natural arch across the valley, below the cliff tops.
    const by = o.h * 0.4;
    const span = half * 0.42;
    for (let x = Math.floor(centre - span); x < centre + span; x++) {
      const f = (x - centre) / span;
      const sag = f * f * 40;
      const thick = 26 + f * f * 40;
      const top = by + sag + sample1D(small, x, 36) * 10;
      for (let y = Math.floor(top); y < top + thick; y++) t.mask[y * o.w + x] = 1;
    }
  },
  spires(o, t, rng) {
    const towers = lattice1D(rng, o.w, 240);
    const mid = lattice1D(rng, o.w, 300);
    const small = lattice1D(rng, o.w, 30);
    const caves = lattice2D(rng, o.w, o.h, 60);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const v = sample1D(towers, x, 240);
      // Low rocky shelves between tall towers whose tops are wide enough to stand on.
      const k = smooth(Math.max(0, Math.min(1, (v - 0.45) / 0.1)));
      const shelf = o.waterY - 110 + sample1D(small, x, 30) * 30;
      const tower = o.h * 0.2 + sample1D(mid, x, 300) * 180 + sample1D(small, x, 30) * 12;
      fillDown(o, t, x, lift(o, shelf + (tower - shelf) * k, sideRamp(o, x, 100)), caves, 0.78);
    }
  },
};

// The four styles added with the map rotation (Dec 2026). New draws from the
// rng only ever go at the end of a style's own function, so other styles'
// maps never change.
const NEW_LAND = {
  volcano(o: MapOptions, t: Terrain, rng: RngState) {
    // One mountain, a bowl-shaped crater on top, lava tubes inside, low shores at the sides.
    const mid = lattice1D(rng, o.w, 140);
    const small = lattice1D(rng, o.w, 34);
    const caves = lattice2D(rng, o.w, o.h, 75);
    const c = o.w * (0.42 + rngFloat(rng) * 0.16);
    const peak = o.h * 0.2 + rngFloat(rng) * o.h * 0.06;
    const crater = 110 + rngFloat(rng) * 50;
    const reach = o.w * 0.46;
    const shore = o.waterY - 120;
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const d = Math.abs(x - c);
      // Slopes: steep near the top, easing out into foothills and shore, from a
      // flat-topped rim round the crater.
      const f = Math.min(1, Math.max(0, d - crater) / reach);
      let top = peak + (shore - peak) * (1 - (1 - f) * (1 - f));
      if (d < crater * 0.75) {
        const k = d / (crater * 0.75);
        top = peak + 60 * smooth(1 - k); // the crater's bowl, below its rim
      }
      top += sample1D(mid, x, 140) * 50 + sample1D(small, x, 34) * 16;
      fillDown(o, t, x, lift(o, top, sideRamp(o, x, 140)), caves, 0.8);
    }
  },
  terraces(o: MapOptions, t: Terrain, rng: RngState) {
    // Flat steps, each a good place to stand, climbing to a plateau in the middle.
    const small = lattice1D(rng, o.w, 40);
    const caves = lattice2D(rng, o.w, o.h, 70);
    const c = o.w * (0.4 + rngFloat(rng) * 0.2);
    const steps = rngInt(rng, 4, 6);
    const rise = (o.waterY - 110 - o.h * 0.26) / steps;
    const reach = Math.max(c - MARGIN, o.w - MARGIN - c) * 0.95;
    // Each step's edge is nudged a little so no two maps step alike.
    const jitter = Array.from({ length: steps + 1 }, () => (rngFloat(rng) - 0.5) * 0.08);
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const f = Math.min(0.999, Math.abs(x - c) / reach);
      const at = steps * (1 - f) + 0.35 + jitter[Math.floor(steps * f)];
      const level = Math.max(0, Math.min(steps, Math.floor(at)));
      // Each step's riser is a steep slope, not a sheer wall: it can be climbed with a jump.
      const ramp = level > 0 && level < steps ? smooth(Math.min(1, (at - level) / 0.2)) : 1;
      const top = o.waterY - 110 - (level - 1 + ramp) * rise + sample1D(small, x, 40) * 8;
      fillDown(o, t, x, lift(o, top, sideRamp(o, x, 90)), caves, 0.82);
    }
  },
  bridges(o: MapOptions, t: Terrain, rng: RngState) {
    // Pillars from the sea with flat tops, thin rock bridges between neighbours.
    const small = lattice1D(rng, o.w, 30);
    const n = Math.max(4, Math.min(7, Math.round((o.w - 2 * MARGIN) / 420) + rngInt(rng, 0, 1)));
    const slot = (o.w - 2 * MARGIN) / n;
    const pillars: { x0: number; x1: number; top: number }[] = [];
    for (let i = 0; i < n; i++) {
      const hw = 45 + rngFloat(rng) * 30;
      const cx = MARGIN + slot * (i + 0.5) + (rngFloat(rng) - 0.5) * (slot - 2 * hw - 120) * 0.6;
      const top = o.h * 0.28 + rngFloat(rng) * o.h * 0.2;
      pillars.push({ x0: Math.max(MARGIN, Math.floor(cx - hw)), x1: Math.min(o.w - MARGIN, Math.ceil(cx + hw)), top });
    }
    for (const p of pillars) {
      for (let x = p.x0; x < p.x1; x++) {
        // Shoulders round off the pillar's top corners a touch.
        const e = Math.min(x - p.x0, p.x1 - 1 - x);
        fillDown(o, t, x, p.top + Math.max(0, 10 - e) + sample1D(small, x, 30) * 6, null, 1);
      }
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = pillars[i];
      const b = pillars[i + 1];
      const thick = 20 + rngFloat(rng) * 10;
      const y0 = Math.max(a.top, b.top) + 30 + rngFloat(rng) * 60;
      const span = b.x0 - a.x1;
      for (let x = a.x1; x < b.x0; x++) {
        const u = (x - a.x1) / span;
        const top = y0 + 4 * span * 0.05 * u * (1 - u) + sample1D(small, x, 30) * 4; // a slight sag
        for (let y = Math.floor(top); y < top + thick; y++) t.mask[y * o.w + x] = 1;
      }
    }
  },
  crater(o: MapOptions, t: Terrain, rng: RngState) {
    // High rims near both sides, a wide basin between them with hummocks in it.
    const mid = lattice1D(rng, o.w, 160);
    const small = lattice1D(rng, o.w, 36);
    const caves = lattice2D(rng, o.w, o.h, 70);
    const c = o.w * (0.46 + rngFloat(rng) * 0.08);
    const half = (o.w - 2 * MARGIN) * 0.34;
    const rim = o.h * 0.3 + rngFloat(rng) * o.h * 0.06;
    const floor = o.waterY - 170;
    for (let x = MARGIN; x < o.w - MARGIN; x++) {
      const d = Math.abs(x - c) / half;
      // Basin floor, a slope up to a wide flat rim, then down to the shore outside.
      let top: number;
      if (d < 0.9) top = floor - (floor - rim) * smooth(Math.max(0, Math.min(1, (d - 0.45) / 0.45)));
      else if (d < 1.15) top = rim;
      else top = rim + (o.waterY - 90 - rim) * smooth(Math.min(1, (d - 1.15) / 0.35));
      top += sample1D(mid, x, 160) * (d < 0.5 ? 80 : 36) + sample1D(small, x, 36) * 14;
      fillDown(o, t, x, lift(o, top, sideRamp(o, x, 120)), caves, 0.8);
    }
  },
};

const LAND: Record<Exclude<MapStyle, 'islands'>, LandFn> = { ...FIRST_LAND, ...NEW_LAND };

/**
 * A row of floating islands around height `cy`: rounded tops to stand on,
 * hanging rocky bottoms. Between `min` and `max` of them, spread across the map.
 */
function floatingTier(o: MapOptions, t: Terrain, rng: RngState, cy: number, min: number, max: number): void {
  const n = rngInt(rng, min, max);
  const slot = (o.w - 2 * MARGIN) / n;
  const bumps = lattice1D(rng, o.w, 30);
  for (let i = 0; i < n; i++) {
    const hw = 70 + rngFloat(rng) * Math.min(130, slot * 0.35);
    const cx = MARGIN + slot * i + slot / 2 + (rngFloat(rng) - 0.5) * (slot - 2 * hw) * 0.8;
    const y0 = cy + (rngFloat(rng) - 0.5) * 120;
    const depth = 40 + rngFloat(rng) * 50;
    for (let x = Math.max(MARGIN, Math.floor(cx - hw)); x < Math.min(o.w - MARGIN, cx + hw); x++) {
      const f = (x - cx) / hw; // -1..1
      const r = 1 - f * f;
      const top = y0 - r * 14 + sample1D(bumps, x, 30) * 6;
      const bottom = y0 + 12 + r * depth * (0.7 + sample1D(bumps, x + 15, 30) * 0.3);
      for (let y = Math.max(0, Math.floor(top)); y < bottom && y < o.waterY - 20; y++) t.mask[y * o.w + x] = 1;
    }
  }
}
