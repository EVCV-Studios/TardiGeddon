import { describe, expect, it } from 'vitest';
import { MAX_POINTS, MAX_TRAILS, ShotTrails } from '../src/render/trails';
import { createWorld, tick } from '../src/sim/world';
import { BTN_FIRE, EMPTY_INPUT, type SimEvent, type WorldState } from '../src/sim/types';
import { presetScheme } from '../src/sim/schemes';

function world(): WorldState {
  const team = (name: string) => ({ name, color: 0xe04848, cpu: false });
  return createWorld({ seed: 5, firstTeam: 0, teams: [team('A'), team('B')], scheme: presetScheme('standard') });
}

/** One tick, recorded the way the renderer does it. */
function step(s: WorldState, trails: ShotTrails, held = 0, pressed = 0): SimEvent[] {
  const events: SimEvent[] = [];
  trails.record(s);
  tick(s, { held, pressed }, events);
  trails.events(events, s.waterY);
  return events;
}

describe('shot trails (src/render/trails.ts)', () => {
  it('follows a real shot to where it ends, and keeps it as that team’s last shot', () => {
    const s = world();
    const trails = new ShotTrails();
    for (let i = 0; i < 500 && s.turn.phase !== 'aim'; i++) step(s, trails);
    const team = s.turn.teamIdx;
    const turn = s.turn.turnNumber;
    step(s, trails, BTN_FIRE, BTN_FIRE);
    for (let i = 0; i < 20; i++) step(s, trails, BTN_FIRE);
    for (let i = 0; i < 5000 && s.turn.turnNumber === turn; i++) step(s, trails, EMPTY_INPUT.held);
    step(s, trails);
    expect(s.turn.turnNumber).toBeGreaterThan(turn);
    const shot = trails.lastShot(team);
    expect(shot.length).toBeGreaterThan(0);
    expect(shot[0].points.length).toBeGreaterThan(3);
    expect(shot[0].end).not.toBeNull();
    // The new turn starts clean, and the other team has no last shot yet.
    expect(trails.current).toEqual([]);
    expect(trails.lastShot(1 - team)).toEqual([]);
  });

  it('remembers the power each team last threw with', () => {
    const s = world();
    const trails = new ShotTrails();
    for (let i = 0; i < 500 && s.turn.phase !== 'aim'; i++) step(s, trails);
    const team = s.turn.teamIdx;
    expect(trails.lastPower(team)).toBeNull();
    step(s, trails, BTN_FIRE, BTN_FIRE);
    for (let i = 0; i < 20; i++) step(s, trails, BTN_FIRE);
    const held = s.turn.power;
    step(s, trails);
    step(s, trails);
    expect(held).toBeGreaterThan(0);
    expect(Math.abs((trails.lastPower(team) ?? 0) - held)).toBeLessThanOrEqual(held / 10);
    expect(trails.lastPower(1 - team)).toBeNull();
  });

  it('never grows without limit', () => {
    const s = world();
    const trails = new ShotTrails();
    const shell = (id: number, x: number) => ({ id, weapon: 'bazooka', x, y: 0, vx: 1, vy: 0, fuse: -1, owner: 0, age: 0, tx: 0, ty: 0, dir: 0, hits: 0 });
    for (let i = 0; i < MAX_POINTS * 3; i++) {
      s.projectiles = Array.from({ length: MAX_TRAILS + 10 }, (_, n) => shell(n, i));
      trails.record(s);
    }
    expect(trails.current.length).toBe(MAX_TRAILS);
    for (const t of trails.current) expect(t.points.length).toBeLessThanOrEqual(MAX_POINTS);
  });

  it('keeps the last shot through a turn that fires nothing', () => {
    const s = world();
    const trails = new ShotTrails();
    s.projectiles = [{ id: 1, weapon: 'bazooka', x: 5, y: 5, vx: 1, vy: 0, fuse: -1, owner: 0, age: 0, tx: 0, ty: 0, dir: 0, hits: 0 }];
    trails.record(s);
    const team = s.turn.teamIdx;
    s.projectiles = [];
    for (let i = 0; i < 3; i++) {
      s.turn.turnNumber++;
      trails.record(s);
    }
    expect(trails.lastShot(team).length).toBe(1);
  });
});
