import { describe, expect, it } from 'vitest';
import { EGGS, isEgg } from '../src/eggs';
import { DUCK_ODDS, EGG_HUNT_BOOST, RAINBOW_ODDS, TICKLE_POKES, Tickles, UFO_ODDS, eggForEvent, eggForNames, eggUnderTap, rollSceneryEggs } from '../src/eggRules';
import { SWIM_ODDS, TORNADO_ODDS_STORM, tick } from '../src/sim/world';
import { rngNext } from '../src/sim/math/prng';
import { EMPTY_INPUT, type SimEvent } from '../src/sim/types';
import { makeWorld, runUntilPhase } from './helpers';

/**
 * Every egg that has ever shipped. Players keep found ones by id, and some
 * have been talked about in public: none may go. Add new ids here too.
 */
const KEEP = ['duck', 'ufo', 'rainbow', 'swimmer', 'tornado', 'tickle', 'milnesium'];

/** Dice that give these numbers in turn, then keep giving the last. */
const dice = (...rolls: number[]) => {
  let i = 0;
  return () => rolls[Math.min(i++, rolls.length - 1)];
};

/** Sets off one egg the way the game does, and says which egg it found. */
const CHECKS: Record<string, () => string | null> = {
  duck: () => {
    const eggs = rollSceneryEggs(dice(0, 0.5, 0.99, 0.99), 'clear', 2000);
    expect(eggs.duck).not.toBeNull();
    // Drawn bobbing at its x on the water: a tap there finds it.
    return eggUnderTap(null, { x: eggs.duck!, y: 600 }, 0, 0, eggs.duck! + 5, 596);
  },
  ufo: () => {
    const eggs = rollSceneryEggs(dice(0.99, 0, 0.99), 'clear', 2000);
    expect(eggs.ufo).toBe(true);
    return eggUnderTap({ x: 300, y: 80 }, null, 310, 85, 0, 0);
  },
  rainbow: () => (rollSceneryEggs(dice(0.99, 0.99, 0), 'sunny', 2000).rainbow ? 'rainbow' : null),
  swimmer: () => {
    // The sim: a tardigrade falls in on the lucky roll and paddles for it.
    const s = makeWorld();
    runUntilPhase(s, 'aim');
    const t = s.tardis.find((x) => x.id !== s.turn.activeTardi)!;
    let a = 0;
    while (rngNext({ a }) % SWIM_ODDS !== 0) a++;
    s.rng.a = a;
    t.x = s.terrain.w / 2;
    t.y = s.waterY + 10;
    t.airborne = true;
    const ev: SimEvent[] = [];
    tick(s, EMPTY_INPUT, ev);
    return ev.map(eggForEvent).find(Boolean) ?? null;
  },
  tornado: () => {
    // The sim: a storm, and the weather dice that bring the tornado next turn.
    const s = makeWorld();
    s.weather.kind = 'storm';
    let a = 0;
    while (rngNext({ a }) % TORNADO_ODDS_STORM !== 0) a++;
    s.weather.rng.a = a;
    runUntilPhase(s, 'aim');
    const ev: SimEvent[] = [];
    tick(s, { held: 0, pressed: 0, cmd: { t: 'skip' } }, ev);
    for (let i = 0; i < 3000 && !ev.some((e) => e.t === 'tornado'); i++) tick(s, EMPTY_INPUT, ev);
    return ev.map(eggForEvent).find(Boolean) ?? null;
  },
  tickle: () => {
    const t = new Tickles();
    for (let i = 1; i < TICKLE_POKES; i++) expect(t.poke()).toBe(false);
    return t.poke() ? 'tickle' : null;
  },
  milnesium: () => eggForNames(['Waddles', '  milnesium ']),
};

describe('easter eggs', () => {
  it('keeps every egg that has ever shipped', () => {
    for (const id of KEEP) expect(isEgg(id), id).toBe(true);
    expect(new Set(EGGS.map((e) => e.id)).size).toBe(EGGS.length);
  });

  it('has a check below for every egg in the list (add one with each new egg)', () => {
    expect(Object.keys(CHECKS).sort()).toEqual(EGGS.map((e) => e.id).sort());
  });

  for (const egg of EGGS) {
    it(`${egg.id} can still be found`, () => {
      expect(CHECKS[egg.id]?.()).toBe(egg.id);
    });
  }

  it('each egg says what sets it off, with a name and a riddle', () => {
    for (const e of EGGS) {
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.riddle.length).toBeGreaterThan(0);
      expect(e.how.length).toBeGreaterThan(10);
    }
  });

  it('turns up far more often during the Spring egg hunt', () => {
    // A roll that finds nothing on a normal day finds the duck and the saucer that weekend.
    const roll = (boost: number) => rollSceneryEggs(dice(1.5 / DUCK_ODDS, 0.5, 1.5 / UFO_ODDS, 0.5), 'sunny', 2000, boost);
    expect(roll(1).duck).toBeNull();
    expect(roll(1).ufo).toBe(false);
    expect(roll(EGG_HUNT_BOOST).duck).not.toBeNull();
    expect(roll(EGG_HUNT_BOOST).ufo).toBe(true);
    expect(EGG_HUNT_BOOST).toBeGreaterThanOrEqual(3);
  });

  it('stays rare, and nothing is found by accident', () => {
    // Most matches have no duck, saucer or rainbow.
    const none = rollSceneryEggs(dice(0.99), 'sunny', 2000);
    expect(none).toEqual({ duck: null, ufo: false, rainbow: false });
    expect(rollSceneryEggs(dice(0), 'rain', 2000).rainbow).toBe(false); // rainbows need sun
    expect([DUCK_ODDS, UFO_ODDS, RAINBOW_ODDS].every((n) => n >= 3)).toBe(true);
    // A tap away from them finds nothing.
    expect(eggUnderTap({ x: 300, y: 80 }, { x: 900, y: 600 }, 500, 300, 100, 100)).toBeNull();
    // Only an exact name, and other events find nothing.
    expect(eggForNames(['Milnesium Jr', 'Tardigrade'])).toBeNull();
    expect(eggForEvent({ t: 'swim', id: 1, x: 0, y: 0, out: true })).toBeNull();
    expect(eggForEvent({ t: 'drown', id: 1 } as SimEvent)).toBeNull();
  });
});
