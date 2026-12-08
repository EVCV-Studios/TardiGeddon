// What sets off each easter egg (src/eggs.ts lists them, with their riddles).
// Every trigger lives here as a small pure rule, so tests/eggs.test.ts can set
// off each one and a later change can't lose an egg without a test failing.
// The game calls these: weather.ts (duck, saucer, rainbow), match.ts (swimmer,
// tornado, space traveller) and ui/menu.ts (tickle). No DOM or Pixi here.
//
// Adding an egg: its entry in EGGS (name and riddle, translated), its rule
// here, the call where it happens, and its check in tests/eggs.test.ts.

import type { SimEvent } from './sim/types';

/** One match in this many has the rubber duck bobbing on the water. */
export const DUCK_ODDS = 25;
/** One match in this many has the flying saucer crossing the sky now and then. */
export const UFO_ODDS = 40;
/** One sunny match in this many has a rainbow. */
export const RAINBOW_ODDS = 3;
/** Pokes of the lobby tardigrade before it flips. */
export const TICKLE_POKES = 10;

/** The rare scenery a match rolls for once (render/weather.ts draws it). `rand`: 0 ≤ r < 1. */
export interface SceneryEggs {
  /** The duck's x on the water (world units), or none. */
  duck: number | null;
  ufo: boolean;
  rainbow: boolean;
}

/** During the Spring egg hunt (render/seasons.ts) the scenery eggs turn up this many times as often. */
export const EGG_HUNT_BOOST = 5;

export function rollSceneryEggs(rand: () => number, weather: string, mapW: number, boost = 1): SceneryEggs {
  return {
    duck: rand() < boost / DUCK_ODDS ? 150 + rand() * (mapW - 300) : null,
    ufo: rand() < boost / UFO_ODDS,
    rainbow: weather === 'sunny' && rand() < Math.min(1, boost / RAINBOW_ODDS),
  };
}

/** Which egg, if any, a tap is on: the saucer (drawn at a screen point) or the duck (a world point). */
export function eggUnderTap(
  ufo: { x: number; y: number } | null,
  duck: { x: number; y: number } | null,
  sx: number,
  sy: number,
  wx: number,
  wy: number,
): 'ufo' | 'duck' | null {
  if (ufo && Math.abs(sx - ufo.x) < 34 && Math.abs(sy - ufo.y) < 22) return 'ufo';
  if (duck && Math.abs(wx - duck.x) < 24 && Math.abs(wy - (duck.y - 6)) < 22) return 'duck';
  return null;
}

/** The egg a sim event finds: a tardigrade swimming for it (sim SWIM_ODDS), or the tornado. */
export function eggForEvent(e: SimEvent): 'swimmer' | 'tornado' | null {
  if (e.t === 'tornado') return 'tornado';
  if (e.t === 'swim' && !e.out) return 'swimmer';
  return null;
}

/** A player's own tardigrade named after Milnesium, the one that survived a trip to space. */
export function eggForNames(names: readonly string[]): 'milnesium' | null {
  return names.some((n) => /^milnesium$/i.test(n.trim())) ? 'milnesium' : null;
}

/** Counts pokes of the lobby tardigrade: true on the one that makes it flip (then it starts again). */
export class Tickles {
  private n = 0;
  poke(): boolean {
    if (++this.n < TICKLE_POKES) return false;
    this.n = 0;
    return true;
  }
}
