import { describe, expect, it } from 'vitest';
import { InputCollector } from '../src/input/input';
import { sanitiseControls, defaultControls } from '../src/input/controls';
import { launchVelocity, tick } from '../src/sim/world';
import { WEAPONS } from '../src/sim/weapons';
import { cleanFrame } from '../server/room';
import { BTN_FIRE, type SimEvent, type WorldState } from '../src/sim/types';
import { makeWorld, runUntilPhase } from './helpers';

/** Feed the collector's frames to the sim, one per tick. */
function step(s: WorldState, input: InputCollector, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < ticks; i++) tick(s, input.frame(), events);
  return events;
}

function ready(): WorldState {
  const s = makeWorld();
  runUntilPhase(s, 'aim');
  return s;
}

describe('drag to aim and fire', () => {
  it('throws at the power the drag asked for, when the finger lets go', () => {
    const s = ready();
    const input = new InputCollector();
    input.dragStart(400);
    step(s, input, 60); // a full charge would be 50 ticks: it holds at 400
    expect(s.turn.charging).toBe(true);
    expect(s.turn.power).toBeGreaterThanOrEqual(400);
    expect(s.turn.power).toBeLessThanOrEqual(400 + 20);
    input.dragEnd(false);
    step(s, input, 3);
    expect(s.projectiles.length).toBeGreaterThan(0);
    expect(s.turn.charging).toBe(false);
  });

  it('follows the finger: drag back in and the power comes down', () => {
    const s = ready();
    const input = new InputCollector();
    input.dragStart(900);
    step(s, input, 60);
    input.dragMove(300);
    step(s, input, 4);
    expect(s.turn.power).toBeLessThanOrEqual(320);
  });

  it('calls the throw off when cancelled, and when let go inside the ring', () => {
    for (const how of ['cancel', 'ring'] as const) {
      const s = ready();
      const input = new InputCollector();
      input.dragStart(700);
      step(s, input, 30);
      if (how === 'cancel') input.dragEnd(true);
      else {
        input.dragMove(0);
        step(s, input, 3);
        input.dragEnd(false);
      }
      step(s, input, 6);
      expect(s.projectiles.length).toBe(0);
      expect(s.turn.charging).toBe(false);
      expect(input.dragging).toBe(false);
    }
  });

  it('a quick flick still throws at the power the finger showed, not what had charged so far', () => {
    for (const power of [300, 900, 1000]) {
      const s = ready();
      const input = new InputCollector();
      const me = s.tardis.find((x) => x.id === s.turn.activeTardi)!;
      input.dragStart(power);
      input.command({ t: 'aim', facing: me.facing, aim: 100 });
      const events: SimEvent[] = [];
      const play = (n: number) => {
        for (let i = 0; i < n && !events.some((e) => e.t === 'fire'); i++) {
          input.charged = s.turn.charging ? s.turn.power : 0; // as match.ts does
          tick(s, input.frame(), events);
        }
      };
      play(4); // let go after 0.08 s: hardly anything has charged
      input.dragEnd(false);
      play(80);
      expect(events.some((e) => e.t === 'fire')).toBe(true);
      const want = launchVelocity(WEAPONS[s.turn.weapon].projectile!, me.facing, 100, power);
      expect(s.projectiles[0].vx).toBeCloseTo(want.vx, 1);
      expect(input.dragging).toBe(false);
    }
  });

  it('holds near full with the bar set to fall back, instead of dropping away', () => {
    const s = ready();
    s.teams[s.turn.teamIdx].charge = 'bounce';
    const input = new InputCollector();
    input.bounces = true;
    input.dragStart(1000);
    step(s, input, 140);
    expect(s.turn.power).toBeGreaterThan(950);
  });

  it('a flick that can never charge lets go of Fire in the end', () => {
    const input = new InputCollector();
    input.charged = 0;
    input.dragStart(800);
    input.dragEnd(false);
    for (let i = 0; i < 200; i++) input.frame();
    expect(input.dragging).toBe(false);
    expect(input.frame().held & BTN_FIRE).toBe(0);
  });

  it('presses Fire once for a weapon with no charge', () => {
    const input = new InputCollector();
    input.dragFire();
    expect(input.frame().held & BTN_FIRE).toBe(BTN_FIRE);
    expect(input.frame().held & BTN_FIRE).toBe(0);
  });

  it('holds at full power until the finger lets go (no throw by itself)', () => {
    const s = ready();
    const input = new InputCollector();
    input.dragStart(1000);
    const events = step(s, input, 120); // a held key would have thrown by now
    expect(events.some((e) => e.t === 'fire')).toBe(false);
    expect(s.turn.charging).toBe(true);
    input.dragEnd(false);
    expect(step(s, input, 3).some((e) => e.t === 'fire')).toBe(true);
  });

  it('keeps the power cap while the finger moves (an aim every frame)', () => {
    const s = ready();
    const input = new InputCollector();
    input.dragStart(400);
    const me = s.tardis.find((x) => x.id === s.turn.activeTardi)!;
    for (let i = 0; i < 80; i++) {
      // A finger never keeps still: a new aim reaches nearly every frame.
      input.command({ t: 'aim', facing: me.facing, aim: 100 + (i % 7) });
      tick(s, input.frame(), []);
    }
    expect(s.turn.charging).toBe(true);
    expect(s.turn.power).toBeLessThanOrEqual(400 + 20);
    // Letting go throws at exactly what the finger asked for, not a step past it.
    input.command({ t: 'aim', facing: me.facing, aim: 100 });
    input.dragEnd(false);
    const f = input.frame();
    expect(f.held & BTN_FIRE).toBe(0);
    expect(f.cmd).toMatchObject({ t: 'aim', p: 400 });
    tick(s, f, []);
    expect(s.projectiles.length).toBe(1);
    const shot = s.projectiles[0];
    const want = launchVelocity(WEAPONS[s.turn.weapon].projectile!, me.facing, 100, 400);
    // (Its first step has already had gravity and wind: the sideways speed tells the power.)
    expect(shot.vx).toBeCloseTo(want.vx, 1);
  });

  it('turns round when the finger crosses to the other side mid-throw', () => {
    const s = ready();
    const input = new InputCollector();
    const me = s.tardis.find((x) => x.id === s.turn.activeTardi)!;
    input.dragStart(500);
    step(s, input, 10);
    expect(s.turn.charging).toBe(true);
    input.command({ t: 'aim', facing: -me.facing, aim: 50 });
    const was = me.facing;
    step(s, input, 1);
    expect(me.facing).toBe(-was);
  });

  it('is cleared when the turn moves on', () => {
    const input = new InputCollector();
    input.dragStart(600);
    input.stopCharging();
    expect(input.dragging).toBe(false);
    expect(input.frame().cmd).toBeUndefined();
  });
});

describe('a drag throw online', () => {
  it('keeps the power cap on an aim through the server', () => {
    expect(cleanFrame([1, 0, { t: 'aim', facing: 1, aim: 40, p: 700 }]).cmd).toEqual({ t: 'aim', facing: 1, aim: 40, p: 700 });
    expect(cleanFrame([1, 0, { t: 'aim', facing: 1, aim: 40 }]).cmd).toEqual({ t: 'aim', facing: 1, aim: 40 });
    expect(cleanFrame([1, 0, { t: 'aim', facing: 1, aim: 40, p: 'x' }]).cmd).toEqual({ t: 'aim', facing: 1, aim: 40 });
  });
});

describe('the drag-aim setting', () => {
  it('throws by default, and only accepts off, point or fire', () => {
    expect(defaultControls().dragAim).toBe('fire');
    const base = defaultControls();
    expect(sanitiseControls({ ...base, dragAim: 'fire' })?.dragAim).toBe('fire');
    expect(sanitiseControls({ ...base, dragAim: 'off' })?.dragAim).toBe('off');
    expect(sanitiseControls({ ...base, dragAim: 'point' })?.dragAim).toBe('point');
    expect(sanitiseControls({ ...base, dragAim: 'bogus' })?.dragAim).toBe('fire');
    expect(sanitiseControls({ keys: base.keys })?.dragAim).toBe('fire');
    // Saved before 1.12.0, when pointing only was the default nobody had picked.
    expect(sanitiseControls({ ...base, dragAim: 'aim' })?.dragAim).toBe('fire');
  });
});
