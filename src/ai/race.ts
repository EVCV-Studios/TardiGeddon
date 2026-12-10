// The CPU in a Rope Race. It works out its whole run on copies of the world
// before setting off (a few milliseconds a tick, like the shot planning in
// cpu.ts): from where it is, it tries casting the Silk Rope at a spread of
// angles, swinging forward for longer or shorter, reeling in or not, and
// letting go near the top of the swing; it keeps the few runs that got
// furthest without a dunking, and goes on from each. Then it presses exactly
// those buttons, which (the sim being deterministic) do exactly that.
//
// Left at that it would be a machine: the best line, pressed perfectly,
// nothing between casts. So the plan is made to race like a person, and the
// person's pauses are worked out INSIDE the plan (so the physics stays right:
// it falls while it waits, and the plan allows for it):
// - a moment to react after letting go, before the next cast;
// - time to turn the aim from the last cast to the next;
// - when it lands on solid ground, a good look round (and a person often
//   chooses to land and look rather than chain on in the air);
// - lower skills try fewer, coarser casts, let go early or late by a wobble,
//   settle for a worse line now and then, and slip (a late release, or a
//   moment's hesitation);
// - and each skill has a time it takes (RaceStyle.time), which the pauses are
//   stretched to fit, a little quicker on an easy course and slower on a hard
//   one, so Expert is quick (but beatable), Normal is slower than a good
//   player, and nobody runs out the clock.

import { deepClone } from '../sim/clone';
import { AIM_MAX, activeTardi, raceFinishX, ropeTrace, tick } from '../sim/world';
import { BTN_FIRE, BTN_LEFT, BTN_RIGHT, BTN_UP, EMPTY_INPUT, PRESS_JUMP, TICK_RATE, type InputFrame, type SimEvent, type WorldState } from '../sim/types';
import type { CpuSkill } from './skills';

/** How a CPU of one skill races. Times are in ticks (50 a second) unless it says seconds. */
export interface RaceStyle {
  /** Rope casts it tries: forward at these aims (fractions of straight up)... */
  aims: number[];
  /** ...and these back the way it came, for getting out of a pit or from under a ledge. */
  backAims: number[];
  /** Lets go after swinging this many ticks (whichever gets furthest). */
  swings: number[];
  /** Reels in for this many ticks at the start of the swing (for height). */
  reels: number[];
  /** Runs kept at each step (the rest are dropped). */
  beam: number;
  /** Ticks to react after letting go, before starting to aim the next cast: from..to. */
  react: [number, number];
  /** Ticks to look round when it has landed on the ground, before the next cast. */
  look: [number, number];
  /** How fast it turns the aim (aim units a tick: it is 1024 from level to straight up). */
  aimRate: number;
  /** The chance, at each cast, of a slip: letting go late, or a moment's hesitation. */
  slip: number;
  /** It lets go this many ticks early or late, at random (a different amount every cast). */
  wobble: number;
  /** The chance, at each cast, that it lands and looks round instead of chaining on in the air. */
  settle: number;
  /** Ticks it studies the course before setting off: from..to. */
  think: [number, number];
  /** How often it settles for a worse line, 0..1. */
  sloppy: number;
  /** How many times a go it falls in the water (on average, 0..2): a bad swing, and back to the start. */
  blunder: number;
  /** Seconds a go usually takes, on an average course (the pauses are stretched to fit). */
  time: number;
  /** How much that varies from go to go (a fraction: 0.1 is plus or minus a tenth). */
  vary: number;
}

/** Tuned by timing every skill round many courses (tests/racecpu.test.ts, docs/RACE_CPU.md). */
export const RACE_STYLES: Record<CpuSkill, RaceStyle> = {
  beginner: { aims: [0.42, 0.62, 0.82], backAims: [0.9], swings: [18, 32, 48, 66], reels: [0, 24], beam: 3, react: [24, 44], look: [70, 130], aimRate: 7, slip: 0.2, wobble: 8, settle: 1, think: [100, 180], sloppy: 0.25, blunder: 0.7, time: 44, vary: 0.1 },
  easy: { aims: [0.42, 0.52, 0.72, 0.92], backAims: [0.8, 0.95], swings: [18, 32, 48, 66, 90], reels: [0, 24], beam: 3, react: [20, 38], look: [60, 110], aimRate: 9, slip: 0.12, wobble: 6, settle: 1, think: [80, 150], sloppy: 0.15, blunder: 0.45, time: 37, vary: 0.1 },
  normal: { aims: [0.42, 0.52, 0.62, 0.78, 0.92], backAims: [0.8, 0.95], swings: [18, 32, 48, 66, 90], reels: [0, 24], beam: 3, react: [14, 28], look: [40, 80], aimRate: 13, slip: 0.06, wobble: 4, settle: 0.8, think: [60, 120], sloppy: 0.07, blunder: 0.15, time: 33, vary: 0.1 },
  hard: { aims: [0.42, 0.52, 0.62, 0.72, 0.82, 0.92], backAims: [0.8, 0.95], swings: [18, 32, 48, 66, 90], reels: [0, 24], beam: 3, react: [10, 20], look: [30, 60], aimRate: 20, slip: 0.03, wobble: 2, settle: 0.7, think: [40, 80], sloppy: 0.04, blunder: 0.05, time: 26, vary: 0.1 },
  perfect: { aims: [0.42, 0.52, 0.62, 0.72, 0.82, 0.92], backAims: [0.8, 0.95], swings: [18, 32, 48, 66, 90], reels: [0, 24], beam: 3, react: [6, 12], look: [15, 35], aimRate: 30, slip: 0, wobble: 0, settle: 0.6, think: [25, 50], sloppy: 0, blunder: 0, time: 20, vary: 0.08 },
};

/** Most steps (casts) in one plan. */
const MAX_STEPS = 40;
/** Longest it hangs in the air waiting (ticks): longer and it would just fall in the water. */
const AIR_PAUSE_MAX = 24;
/** Longest it spends turning the aim while still in the air. */
const AIR_AIM_MAX = 18;
/** Longest it stands looking at one place (ticks), however long it has to fill. */
const MAX_LOOK = 120;
/** Ticks (fall time) it gives a landing before it gives up on it. */
const LAND_MAX = 160;
/** A go on an average course takes this long when it only does what physics asks (seconds): how its time scales to the course. */
const AVERAGE_COURSE = 12;
/** It aims to be done this long (ticks) before the turn runs out. */
const MARGIN = 6 * TICK_RATE;

function between(range: [number, number]): number {
  return range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
}

/** How one cast goes: the pauses it takes before it and how it lets go. Drawn once for each step, the same for every line tried at that step. */
interface Mood {
  react: number;
  look: number;
  /** A moment's hesitation (a slip). */
  hesitate: number;
  /** Ticks early (-) or late (+) it lets go. */
  release: number;
  /** It lands and looks round this time. */
  settle: boolean;
}

function newMood(style: RaceStyle): Mood {
  const slip = Math.random() < style.slip;
  const late = slip && Math.random() < 0.5;
  return {
    react: between(style.react),
    look: between(style.look),
    hesitate: slip && !late ? between([20, 45]) : 0,
    release: Math.round((Math.random() * 2 - 1) * style.wobble) + (late ? between([6, 14]) : 0),
    settle: Math.random() < style.settle,
  };
}

/**
 * A copy of the world to rehearse on. The terrain is shared, not copied:
 * nothing in a Rope Race changes it (its blasts don't dig: sim explode()), and
 * copying it for every try would be most of the work.
 */
function raceClone(s: WorldState): WorldState {
  const { terrain, ...rest } = s;
  const c = deepClone(rest) as WorldState;
  c.terrain = terrain;
  return c;
}

interface Run {
  s: WorldState;
  frames: InputFrame[];
  finished: boolean;
  /** It ended in a dunking (a blunder, on purpose): the world has put it back at the start. */
  dunked?: boolean;
  score: number;
  /** Ticks of it that were pauses. */
  paused: number;
  /** Where in `frames` it stood still on the ground (a place to take a longer look: ticks added there change nothing else). */
  stops: number[];
}

/** Press `f` on `s`. Not 'ok' if that went wrong: a dunking (back to the start: 'dunked'), or the go is over without finishing ('failed'). */
function press(s: WorldState, f: InputFrame, frames: InputFrame[], ev: SimEvent[]): 'ok' | 'finished' | 'dunked' | 'failed' {
  const me = s.turn.activeTardi;
  ev.length = 0;
  tick(s, f, ev);
  frames.push(f);
  for (const e of ev) {
    if (e.t === 'finish') return 'finished';
    if (e.t === 'drown' && e.id === me) return 'dunked';
  }
  return s.turn.phase === 'aim' ? 'ok' : 'failed';
}

/** Stand (or fall, or drift) for `n` ticks. */
function wait(s: WorldState, n: number, frames: InputFrame[], ev: SimEvent[]): ReturnType<typeof press> {
  let res: ReturnType<typeof press> = 'ok';
  for (let i = 0; i < n && res === 'ok'; i++) res = press(s, EMPTY_INPUT, frames, ev);
  return res;
}

/** How good a place to have got to: far along, not about to fall in, with something to rope onto next. */
function score(s: WorldState, frames: number, finished: boolean): number {
  const me = activeTardi(s)!;
  if (finished) return 1e9 - frames;
  let v = me.x - frames * 0.25;
  if (me.y > s.waterY - 90 && me.airborne) v -= 200;
  if (me.airborne && !catchable(s)) v -= 600;
  return v;
}

/** Is there something to rope onto from here? */
function catchable(s: WorldState): boolean {
  const me = activeTardi(s)!;
  for (const f of [1, -1]) for (const a of [0.55, 0.75, 0.95]) if (ropeTrace(s.terrain, me.x, me.y, f, Math.round(AIM_MAX * a)).hit) return true;
  return false;
}

/**
 * The pause before the next cast, taken by a run that was picked to go on:
 * react after letting go (it falls meanwhile, so not for long), or look round
 * on landing; or a slip's hesitation. Done once a run is picked rather than
 * for every try, which is also how it finds that standing there is a bad idea
 * (a mine goes off): it then pauses for less, or not at all.
 */
function rest(r: Run, mood: Mood, scale: number, ev: SimEvent[]): Run {
  const me = activeTardi(r.s)!;
  const airborne = me.airborne;
  let want = Math.round((airborne ? mood.react + mood.hesitate : mood.look + mood.hesitate) * scale);
  if (airborne) want = Math.min(want, AIR_PAUSE_MAX);
  for (const part of [1, 0.5, 0.25]) {
    const n = Math.round(want * part);
    if (n < 1) break;
    const s = raceClone(r.s);
    const frames = r.frames.slice();
    const res = wait(s, n, frames, ev);
    const now = activeTardi(s)!;
    // Standing still on the ground: a place a longer look can be added later.
    const still = !now.airborne && !now.rope && now.vx === 0 && now.vy === 0;
    const stops = still ? [...r.stops, frames.length] : r.stops;
    if (res === 'finished') return { s, frames, finished: true, score: score(s, frames.length, true), paused: r.paused + n, stops };
    if (res === 'ok') return { s, frames, finished: false, score: score(s, frames.length, false), paused: r.paused + n, stops };
  }
  return r;
}

/**
 * Every next step from `from` (which has had its pause already: rest()): rope
 * casts and swings, or (on the ground near the finish) a walk across the
 * line. `scale` (0..) is how much of the person's pauses to take turning the
 * aim. With `settle` it lands and looks round instead of chaining on. With
 * `blunder` the tries that end in the water are kept too (marked `dunked`).
 */
function* steps(from: Run, ev: SimEvent[], style: RaceStyle, mood: Mood, scale: number, settle: boolean, blunder: boolean): Generator<void, Run[]> {
  const out: Run[] = [];
  const base = from;
  const me0 = activeTardi(base.s)!;
  const finishX = raceFinishX(base.s.race!);
  if (!me0.airborne && me0.x > finishX - 320) {
    // Walk to the finish line (hopping anything in the way).
    const s = raceClone(base.s);
    const frames = base.frames.slice();
    let res: ReturnType<typeof press> = 'ok';
    let lastX = me0.x;
    for (let i = 0; i < 500 && res === 'ok'; i++) {
      const me = activeTardi(s)!;
      const stuck = !me.airborne && Math.abs(me.x - lastX) < 0.1 && i > 2;
      lastX = me.x;
      res = press(s, { held: BTN_RIGHT, pressed: stuck ? PRESS_JUMP : 0 }, frames, ev);
    }
    if (res === 'finished') return [{ s, frames, finished: true, score: score(s, frames.length, true), paused: base.paused, stops: base.stops }];
  }
  const casts: [1 | -1, number][] = [...style.aims.map((a): [1 | -1, number] => [1, a]), ...style.backAims.map((a): [1 | -1, number] => [-1, a])];
  const releases = style.swings.map((k) => Math.max(8, k + mood.release));
  const last = Math.max(...releases);
  for (const [facing, a] of casts) {
    const aim = Math.round(AIM_MAX * a);
    if (!ropeTrace(base.s.terrain, me0.x, me0.y, facing, aim).hit) continue;
    // Turning the aim from where it was takes time (more to swing right round to face the other way).
    let turning = Math.round(((Math.abs(aim - base.s.turn.aim) + (facing === me0.facing ? 0 : AIM_MAX / 4)) / style.aimRate) * scale);
    if (me0.airborne) turning = Math.min(turning, AIR_AIM_MAX);
    for (const reel of style.reels) {
      yield;
      const s = raceClone(base.s);
      const frames = base.frames.slice();
      if (turning > 0 && wait(s, turning, frames, ev) !== 'ok') continue;
      // Aim, then cast (Fire must be up the tick before).
      if (press(s, { held: 0, pressed: 0, cmd: { t: 'weapon', id: 'rope' } }, frames, ev) !== 'ok') continue;
      if (press(s, { held: 0, pressed: 0, cmd: { t: 'aim', facing, aim } }, frames, ev) !== 'ok') continue;
      let res = press(s, { held: BTN_FIRE, pressed: 0 }, frames, ev);
      const me = activeTardi(s)!;
      if (res !== 'ok' || !me.rope) continue;
      const fwd = facing === 1 ? BTN_RIGHT : BTN_LEFT;
      for (let k = 1; k <= last && res === 'ok' && me.rope; k++) {
        res = press(s, { held: (backwards(facing, k) ? 0 : fwd) | (k <= reel ? BTN_UP : 0), pressed: 0 }, frames, ev);
        if (res === 'finished') {
          out.push({ s: raceClone(s), frames: frames.slice(), finished: true, score: score(s, frames.length, true), paused: base.paused + turning, stops: base.stops });
          break;
        }
        if (res === 'dunked' && blunder) out.push({ s: raceClone(s), frames: frames.slice(), finished: false, dunked: true, score: 0, paused: base.paused + turning, stops: base.stops });
        if (res !== 'ok' || !releases.includes(k)) continue;
        // Let go here, and coast to about the top of the flight (or until it lands).
        const c = raceClone(s);
        const cf = frames.slice();
        let cr = press(c, { held: 0, pressed: PRESS_JUMP }, cf, ev);
        const cm = activeTardi(c)!;
        for (let i = 0; i < 40 && cr === 'ok' && cm.airborne && !cm.rope && cm.vy < -0.3; i++) cr = press(c, EMPTY_INPUT, cf, ev);
        if (settle && cr === 'ok') {
          // ...or fall on to solid ground (or across the line), and stop there.
          for (let i = 0; i < LAND_MAX && cr === 'ok' && cm.airborne; i++) cr = press(c, EMPTY_INPUT, cf, ev);
          if (cr === 'ok' && cm.airborne) continue;
        }
        if (cr === 'dunked' && blunder) out.push({ s: c, frames: cf, finished: false, dunked: true, score: 0, paused: base.paused + turning, stops: base.stops });
        if (cr === 'failed' || cr === 'dunked') continue;
        out.push({ s: c, frames: cf, finished: cr === 'finished', score: score(c, cf.length, cr === 'finished'), paused: base.paused + turning, stops: base.stops });
      }
    }
  }
  return out;
}

/** Casting backwards (out of a pit), it swings that way for a bit, then turns for the finish. */
function backwards(facing: 1 | -1, k: number): boolean {
  return facing === -1 && k > 20;
}

/** Usually the best; with `sloppy`, now and then the next one down. */
function pick<T>(sorted: T[], sloppy: number): T {
  return sorted.length > 1 && Math.random() < sloppy * 0.5 ? sorted[1] : sorted[0];
}

interface Found {
  frames: InputFrame[];
  /** It got all the way to the finish within the time it had. */
  finished: boolean;
  /** Ticks of the pauses in `frames`. */
  paused: number;
  /** Where it stood still on the ground (Run.stops). */
  stops: number[];
}

/** One search for a run, taking `scale` of the person's pauses. `finished` says it got all the way within `budget` ticks. */
function* search(live: WorldState, style: RaceStyle, scale: number, budget: number, blunders = 0): Generator<void, Found> {
  const ev: SimEvent[] = [];
  const moods = Array.from({ length: MAX_STEPS }, () => newMood(style));
  let beam: Run[] = [{ s: raceClone(live), frames: [], finished: false, score: -Infinity, paused: 0, stops: [] }];
  let best: Run | null = null;
  // It means to fall in this many times, the first after a cast or three.
  let blunderAt = blunders > 0 ? between([0, 3]) : -1;
  for (let step = 0; step < MAX_STEPS && beam.length; step++) {
    const settle = moods[step].settle && scale > 0;
    const next: Run[] = [];
    const blunder = blunders > 0 && step >= blunderAt;
    for (const run of beam) next.push(...(yield* steps(run, ev, style, moods[step], scale, settle, blunder)));
    // Nowhere to land from here: chain on in the air after all.
    if (!next.length && settle) for (const run of beam) next.push(...(yield* steps(run, ev, style, moods[step], scale, false, blunder)));
    const dunks = next.filter((r) => r.dunked);
    if (blunder && dunks.length) {
      // Splash. Back at the start, with the clock still running.
      blunders--;
      blunderAt = step + 2 + between([0, 3]);
      const d = dunks[Math.floor(Math.random() * dunks.length)];
      beam = d.frames.length < budget ? [{ ...d, dunked: false, score: 0 }] : [];
      continue;
    }
    for (let i = next.length - 1; i >= 0; i--) if (next[i].dunked) next.splice(i, 1);
    const done = next.filter((r) => r.finished && r.frames.length < budget).sort((a, b) => a.frames.length - b.frames.length);
    if (done.length) {
      const r = pick(done, style.sloppy);
      return { frames: r.frames, finished: true, paused: r.paused, stops: r.stops };
    }
    next.sort((a, b) => b.score - a.score);
    // Keep a few, not all bunched in the same place. Each takes its pause first (which can spoil a place: the fall, a mine
    // going off), so twice as many are tried and the best of them, after their pauses, go on.
    const crowded = (list: Run[], r: Run): boolean => {
      const me = activeTardi(r.s)!;
      return list.some((o) => Math.abs(activeTardi(o.s)!.x - me.x) < 25 && Math.abs(activeTardi(o.s)!.y - me.y) < 25);
    };
    let pool: Run[] = [];
    for (const r of next) {
      if (r.frames.length >= budget || crowded(pool, r)) continue;
      pool.push(r);
      if (pool.length >= style.beam * 2) break;
    }
    if (scale > 0 && step + 1 < MAX_STEPS) {
      pool = pool.map((r) => rest(r, moods[step + 1], scale, ev));
      const home = pool.filter((r) => r.finished && r.frames.length < budget).sort((a, b) => a.frames.length - b.frames.length);
      if (home.length) return { frames: home[0].frames, finished: true, paused: home[0].paused, stops: home[0].stops };
      pool = pool.filter((r) => r.frames.length < budget).sort((a, b) => b.score - a.score);
    }
    beam = [];
    for (const r of pool) {
      if (crowded(beam, r)) continue;
      beam.push(r);
      if (beam.length >= style.beam) break;
    }
    if (beam.length && (!best || beam[0].score > best.score)) best = beam[0];
    if (beam.length && style.sloppy > 0 && Math.random() < style.sloppy) beam = [pick(beam, 1)];
  }
  return { frames: best && best.frames.length ? best.frames : [], finished: false, paused: best?.paused ?? 0, stops: best?.stops ?? [] };
}

/**
 * Plays `frames` on a copy of the world and says whether they finish, and when.
 * (Frames with ticks of waiting added at its stops must still end on the line.)
 */
function finishes(live: WorldState, frames: InputFrame[], ev: SimEvent[]): boolean {
  const s = raceClone(live);
  for (let i = 0; i < frames.length; i++) {
    const res = press(s, frames[i], [], ev);
    if (res === 'finished') return i === frames.length - 1;
    if (res === 'failed') return false; // (a dunking is a blunder it planned: it is put back at the start)
  }
  return false;
}

/**
 * The CPU's run from where it stands to the finish line: the frames to press,
 * one per tick. If it can't find a way all the way there, the best start it
 * found (it plans again from where that leaves it). Null if nothing works.
 *
 * `think` is how long it will stand and study the course first (that is part
 * of the time it takes). `pace` stretches (above 1) or squeezes (below 1) the
 * time it aims for.
 *
 * It plans a run with a person's pauses in it. Then it works out how long a
 * go it means to take (RaceStyle.time, a little more or less for the course
 * and the day) and, if the run is quicker than that, stands about a little
 * longer at the places where it stood on the ground to look (a longer look
 * changes nothing else, and the run is played through again to be sure). A
 * run that is too slow for the time it has is planned again without the
 * pauses.
 */
export function* planRace(live: WorldState, style: RaceStyle, think = 0, pace = 1): Generator<void, InputFrame[] | null> {
  // Ticks since the turn began (standing there studying the course too), and the most it may take from now.
  const gone = live.scheme.turnTime * TICK_RATE - live.turn.timer + think;
  const limit = live.turn.timer - think - MARGIN;
  // How many times it will fall in this go: it may be none, and an Expert never does.
  const blunders = Math.floor(style.blunder) + (Math.random() < style.blunder % 1 ? 1 : 0);
  const trickier = { ...style, aims: RACE_STYLES.perfect.aims, backAims: RACE_STYLES.perfect.backAims, swings: RACE_STYLES.perfect.swings, reels: RACE_STYLES.perfect.reels };
  let found = yield* search(live, style, 1, limit, blunders);
  // Too slow with its slips? It keeps its head this time...
  if (!found.finished && blunders) found = yield* search(live, style, 1, limit);
  // ...or it doesn't stop to look round...
  if (!found.finished && style.settle > 0) found = yield* search(live, { ...style, settle: 0 }, 1, limit);
  // ...or it tries trickier casts than it usually would...
  if (!found.finished) found = yield* search(live, trickier, 1, limit);
  // ...or it pauses less...
  for (const scale of [0.5, 0.25]) if (!found.finished) found = yield* search(live, trickier, scale, limit);
  // ...or it hurries, with no pauses...
  if (!found.finished) found = yield* search(live, style, 0, limit);
  // ...or tries everything it knows, as fast as it can.
  if (!found.finished && style !== RACE_STYLES.perfect) found = yield* search(live, RACE_STYLES.perfect, 0, live.turn.timer - think - 10);
  if (!found.finished) return found.frames.length ? found.frames : null;
  // How long it wants this go to take: its time, nudged for how hard the course is and for the day.
  const hardness = Math.max(0.8, Math.min(1.25, Math.sqrt((found.frames.length - found.paused + gone) / TICK_RATE / AVERAGE_COURSE)));
  const day = 1 + (Math.random() * 2 - 1) * style.vary;
  const aim = Math.min(Math.round(style.time * hardness * day * pace * TICK_RATE) - gone, limit);
  const extra = aim - found.frames.length;
  // The places it can stand a while longer: where it stood on the ground to look, and at the start.
  const me = activeTardi(live)!;
  const stops = !me.airborne && me.vx === 0 && me.vy === 0 ? [0, ...found.stops] : found.stops;
  if (extra < 25 || !stops.length) return found.frames;
  // Spread what it has to fill over them, some longer than others (the start, being at the start, takes less).
  const ev: SimEvent[] = [];
  for (const fraction of [1, 0.6, 0.3]) {
    const total = Math.round(extra * fraction);
    const weights = stops.map((at) => (at === 0 ? 0.5 : 0.4 + Math.random()));
    const sum = weights.reduce((a, b) => a + b, 0);
    const adds = weights.map((w) => Math.min(MAX_LOOK, Math.round((total * w) / sum)));
    const frames: InputFrame[] = [];
    let at = 0;
    stops.forEach((stop, i) => {
      for (; at < stop; at++) frames.push(found.frames[at]);
      for (let k = 0; k < adds[i]; k++) frames.push(EMPTY_INPUT);
    });
    for (; at < found.frames.length; at++) frames.push(found.frames[at]);
    if (frames.length < limit && finishes(live, frames, ev)) return frames;
  }
  return found.frames;
}
