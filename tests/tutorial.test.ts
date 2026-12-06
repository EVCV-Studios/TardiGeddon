import { describe, expect, it } from 'vitest';
import { AIM_MAX, activeTardi, createWorld, tick } from '../src/sim/world';
import { BTN_FIRE, BTN_LEFT, BTN_RIGHT, EMPTY_INPUT, PRESS_JUMP, TICK_RATE, type Command, type SimEvent, type WorldState } from '../src/sim/types';
import { presetScheme } from '../src/sim/schemes';
import { LESSON_MAPS, lessonWorld } from '../src/ui/lessonWorlds';
import { LESSON_IDS, offerFor, type School } from '../src/ui/lessons';
import { TutorialDummy, dummyPlayer } from '../src/ui/tutorial';

const you = { name: 'You', color: 0xe04848, cpu: false, names: ['Tester', 'B', 'C', 'D'] };
const press = (cmd: Command) => ({ ...EMPTY_INPUT, cmd });

/** Run until it's your turn to aim again (the dummies skip theirs), or the lesson is over. */
function untilYourTurn(s: WorldState, events: SimEvent[] = []): void {
  for (let i = 0; i < 90 * TICK_RATE; i++) {
    if (s.turn.phase === 'gameover' || (s.turn.phase === 'aim' && s.turn.teamIdx === 0)) return;
    tick(s, s.turn.phase === 'aim' ? dummyPlayer.next() : EMPTY_INPUT, events);
  }
  throw new Error('your turn never came');
}

const alive = (s: WorldState, i: number) => s.tardis.find((x) => x.id === s.teams[1].tardiIds[i])!.alive;

/** Popped, or has taken enough to pop when the turn is over. */
const done = (s: WorldState, i: number) => !alive(s, i) || dummyAt(s, i).pendingDmg >= dummyAt(s, i).hp;

interface Shot {
  weapon: string;
  facing: 1 | -1;
  aim: number;
  /** Ticks Fire is held. */
  hold: number;
  fuse?: number;
  target?: { x: number; y: number };
}

/** Take one shot the way a player would, and let the turn play out. */
function shoot(s: WorldState, shot: Shot, wind = 0): void {
  const events: SimEvent[] = [];
  s.wind = wind;
  tick(s, press({ t: 'weapon', id: shot.weapon }), events);
  if (shot.fuse) tick(s, press({ t: 'fuse', s: shot.fuse }), events);
  if (shot.target) tick(s, press({ t: 'target', ...shot.target }), events);
  tick(s, press({ t: 'aim', facing: shot.facing, aim: shot.aim }), events);
  for (let i = 0; i < shot.hold; i++) tick(s, { ...EMPTY_INPUT, held: BTN_FIRE }, events);
  tick(s, EMPTY_INPUT, events);
  // (A second shotgun shot is aimed separately, so only play out a spent turn.)
  for (let i = 0; i < 30 * TICK_RATE && s.turn.phase !== 'gameover'; i++) {
    if (s.turn.phase === 'aim' && (s.turn.teamIdx === 0 || i > 0)) break;
    tick(s, EMPTY_INPUT, events);
  }
}

/** Search the aims and powers for a shot that pops those dummies; take it on the real world. */
function find(s: WorldState, base: Pick<Shot, 'weapon' | 'fuse' | 'target'>, dummies: number[], o: { wind?: number; facing?: (1 | -1)[]; holds?: number[] } = {}): Shot {
  untilYourTurn(s);
  const holds = o.holds ?? Array.from({ length: 20 }, (_, i) => 6 + i * 3);
  for (const facing of o.facing ?? [1, -1]) {
    for (let a = -8; a <= 40; a++) {
      for (const hold of holds) {
        const shot: Shot = { ...base, facing, aim: Math.round((AIM_MAX * a) / 44), hold };
        const copy = structuredClone(s);
        shoot(copy, shot, o.wind);
        if (dummies.every((i) => done(copy, i))) {
          shoot(s, shot, o.wind);
          return shot;
        }
      }
    }
  }
  throw new Error(`no ${base.weapon} shot pops dummies ${dummies.join(', ')}`);
}

const dummyAt = (s: WorldState, i: number) => s.tardis.find((x) => x.id === s.teams[1].tardiIds[i])!;

/** Walk (hopping when stuck) until within `reach` of a dummy, facing it. */
function walkUpTo(s: WorldState, i: number, reach: number): void {
  untilYourTurn(s);
  const events: SimEvent[] = [];
  let last = 0;
  for (let n = 0; n < 30 * TICK_RATE; n++) {
    const me = activeTardi(s)!;
    const dx = dummyAt(s, i).x - me.x;
    if (!me.airborne && Math.abs(dx) < reach && Math.sign(dx) === me.facing) return;
    const stuck = n % 25 === 24 && Math.abs(me.x - last) < 1;
    if (n % 25 === 0) last = me.x;
    tick(s, { held: dx > 0 ? BTN_RIGHT : BTN_LEFT, pressed: stuck ? PRESS_JUMP : 0 }, events);
  }
  throw new Error('never got there');
}

const WIND = 0.7;

describe('Tardi School lessons can be finished', () => {
  it('every lesson starts with you and its dummies standing where the map puts them, on your turn', () => {
    for (const id of LESSON_IDS) {
      const s = lessonWorld(id, you);
      expect(s.teams.map((t) => t.cpu)).toEqual([false, true]);
      expect(s.tardis).toHaveLength(1 + LESSON_MAPS[id].dummies.length);
      expect(s.objects).toEqual([]);
      expect(s.turn.teamIdx).toBe(0);
      const before = s.tardis.map((t) => [Math.round(t.x), Math.round(t.y)]);
      const events: SimEvent[] = [];
      for (let i = 0; i < 5 * TICK_RATE; i++) tick(s, EMPTY_INPUT, events);
      // Nobody slides off their ledge or into the sea.
      s.tardis.forEach((t, i) => {
        expect(Math.abs(t.x - before[i][0]), `${id} ${i}`).toBeLessThan(3);
        expect(Math.abs(t.y - before[i][1]), `${id} ${i}`).toBeLessThan(3);
        expect(t.alive).toBe(true);
      });
    }
  });

  it('first lesson: the post, the wall, the ledges and the row, then you have won', { timeout: 240_000 }, () => {
    const s = lessonWorld('first', you);
    find(s, { weapon: 'bazooka' }, [0], { facing: [-1] });
    find(s, { weapon: 'grenade' }, [1], { facing: [1] });
    // The shotgun: two shots in the one turn.
    untilYourTurn(s);
    for (const i of [2, 3].filter((n) => alive(s, n))) find(s, { weapon: 'shotgun' }, [i], { holds: [2] });
    untilYourTurn(s);
    expect([alive(s, 2), alive(s, 3)]).toEqual([false, false]);
    if ([4, 5, 6].some((n) => alive(s, n))) {
      untilYourTurn(s);
      const mid = dummyAt(s, 5);
      shoot(s, { weapon: 'airstrike', target: { x: mid.x, y: mid.y }, facing: 1, aim: 0, hold: 2 });
    }
    expect(s.tardis.filter((t) => t.team === 1 && t.alive)).toEqual([]);
    expect(s.turn.phase).toBe('gameover');
    expect(s.turn.winner).toBe(0);
  });

  it('wind lesson: the open dummy in the wind, then the homing spore over the tall wall', { timeout: 240_000 }, () => {
    const s = lessonWorld('wind', you);
    find(s, { weapon: 'bazooka' }, [0], { wind: WIND, facing: [1] });
    const far = dummyAt(s, 1);
    if (far.alive) find(s, { weapon: 'homing', target: { x: far.x, y: far.y } }, [1], { wind: WIND, facing: [1] });
    expect(s.turn.winner).toBe(0);
  });

  it('cluster lesson: the huddle behind the low wall, in a few throws', { timeout: 240_000 }, () => {
    const s = lessonWorld('cluster', you);
    for (let turn = 0; turn < 3 && [0, 1, 2].some((i) => alive(s, i)); turn++) {
      find(s, { weapon: 'cluster', fuse: 2 + turn }, [[0, 1, 2].find((i) => alive(s, i))!], { facing: [1] });
    }
    expect(s.turn.winner).toBe(0);
  });

  it('punch lesson: walk up to each and punch', () => {
    const s = lessonWorld('punch', you);
    for (const i of [0, 1]) {
      walkUpTo(s, i, 20);
      shoot(s, { weapon: 'firepunch', facing: activeTardi(s)!.facing, aim: 0, hold: 2 });
      expect(alive(s, i)).toBe(false);
    }
    expect(s.turn.winner).toBe(0);
  });

  it('the dummies only look about and shuffle on their turns: nobody leaves their spot', () => {
    for (const id of LESSON_IDS) {
      const s = lessonWorld(id, you);
      const dummy = new TutorialDummy();
      const homes = s.tardis.map((t) => [t.x, t.y]);
      const events: SimEvent[] = [];
      for (let i = 0; i < 90 * TICK_RATE; i++) {
        const theirs = s.turn.teamIdx === 1;
        const input = theirs ? dummy.next(s) : s.turn.phase === 'aim' ? press({ t: 'skip' }) : EMPTY_INPUT;
        if (theirs) expect(input.held & BTN_FIRE).toBe(0);
        tick(s, input, events);
      }
      s.tardis.forEach((t, i) => {
        if (t.team !== 1) return;
        expect(t.alive).toBe(true);
        expect(Math.abs(t.x - homes[i][0]), `${id} ${i}`).toBeLessThan(25);
        expect(Math.abs(t.y - homes[i][1]), `${id} ${i}`).toBeLessThan(6);
      });
    }
  });
});

describe('a new lesson each day you play', () => {
  const fresh: School = { done: [], offer: null, day: '', seen: false };

  it('waits for the first lesson to be tried, then offers the next one not done', () => {
    expect(offerFor(fresh, '2026-12-07', false)).toEqual(fresh);
    expect(offerFor(fresh, '2026-12-07', true).offer).toBe('wind');
    expect(offerFor({ ...fresh, done: ['wind'] }, '2026-12-07', true).offer).toBe('cluster');
  });

  it('keeps a lesson waiting, however long you are away, and offers no second one the same day', () => {
    const waiting: School = { done: ['first'], offer: 'wind', day: '2026-12-07', seen: true };
    expect(offerFor(waiting, '2027-03-01', true)).toEqual(waiting);
    const justDone: School = { done: ['first', 'wind'], offer: null, day: '2026-12-07', seen: true };
    expect(offerFor(justDone, '2026-12-07', true).offer).toBeNull();
    expect(offerFor(justDone, '2026-12-08', true)).toMatchObject({ offer: 'cluster', seen: false });
  });

  it('goes quiet once every lesson is done', () => {
    expect(offerFor({ ...fresh, done: [...LESSON_IDS] }, '2026-12-08', true).offer).toBeNull();
  });
});

describe('coming back from a pop (Scheme.respawn)', () => {
  it('popped or drowned, you come back and the match carries on', () => {
    const s = createWorld({ seed: 20241, firstTeam: 0, teams: [you, { name: 'Other', color: 0x9aa4ad, cpu: true }], scheme: { ...presetScheme('standard'), tardisPerTeam: 1, mines: 0, drums: 0, crateChance: 0, windMax: 0, roundTime: 60, mapStyle: 'islands', weather: false, respawn: true } });
    const skip = () => (s.turn.phase === 'aim' ? press({ t: 'skip' }) : EMPTY_INPUT);
    const me = s.tardis.find((t) => t.team === 0)!;
    me.x = 30;
    me.y = s.waterY + 20;
    me.airborne = true;
    const events: SimEvent[] = [];
    for (let i = 0; i < 20 * TICK_RATE && !events.some((e) => e.t === 'respawn'); i++) tick(s, skip(), events);
    expect(events.some((e) => e.t === 'drown')).toBe(true);
    expect(events.some((e) => e.t === 'respawn')).toBe(true);
    expect(me.alive).toBe(true);
    expect(me.hp).toBe(100);
    expect(me.y).toBeLessThan(s.waterY);
    me.pendingDmg = 500;
    events.length = 0;
    for (let i = 0; i < 20 * TICK_RATE && !events.some((e) => e.t === 'respawn'); i++) tick(s, skip(), events);
    expect(events.some((e) => e.t === 'death')).toBe(true);
    expect(me.alive).toBe(true);
    for (let i = 0; i < 10 * TICK_RATE; i++) tick(s, skip(), events);
    expect(s.turn.phase).not.toBe('gameover');
  });
});
