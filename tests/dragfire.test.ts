import { describe, expect, it } from 'vitest';
import { InputCollector } from '../src/input/input';
import { sanitiseControls, defaultControls } from '../src/input/controls';
import { tick } from '../src/sim/world';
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

  it('presses Fire once for a weapon with no charge', () => {
    const input = new InputCollector();
    input.dragFire();
    expect(input.frame().held & BTN_FIRE).toBe(BTN_FIRE);
    expect(input.frame().held & BTN_FIRE).toBe(0);
  });

  it('is cleared when the shot goes off by itself (full power held)', () => {
    const s = ready();
    const input = new InputCollector();
    input.dragStart(1000);
    const events = step(s, input, 80); // full for 20 ticks, then it throws by itself
    expect(events.some((e) => e.t === 'fire')).toBe(true);
    input.stopCharging();
    expect(input.dragging).toBe(false);
  });
});

describe('the drag-aim setting', () => {
  it('is Aim by default and only accepts off, aim or fire', () => {
    expect(defaultControls().dragAim).toBe('aim');
    const base = defaultControls();
    expect(sanitiseControls({ ...base, dragAim: 'fire' })?.dragAim).toBe('fire');
    expect(sanitiseControls({ ...base, dragAim: 'off' })?.dragAim).toBe('off');
    expect(sanitiseControls({ ...base, dragAim: 'bogus' })?.dragAim).toBe('aim');
    expect(sanitiseControls({ keys: base.keys })?.dragAim).toBe('aim');
  });
});
