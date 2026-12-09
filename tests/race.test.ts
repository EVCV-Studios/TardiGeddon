import { describe, expect, it } from 'vitest';
import { AIM_MAX, RACE_FINISH_BEFORE, TARDI_R, activeTardi, createWorld, raceFinishX, ropeTrace, tick } from '../src/sim/world';
import { BTN_DOWN, BTN_FIRE, BTN_RIGHT, BTN_UP, EMPTY_INPUT, PRESS_JUMP, TICK_RATE, type Command, type InputFrame, type SimEvent, type Tardi, type WorldState } from '../src/sim/types';
import { presetScheme } from '../src/sim/schemes';
import { isSolid } from '../src/sim/terrain/terrain';
import { makeWorld, run, runUntilPhase } from './helpers';

function race(seed = 3): WorldState {
  return createWorld({
    seed,
    teams: [
      { name: 'A', color: 1, cpu: false },
      { name: 'B', color: 2, cpu: false },
    ],
    scheme: presetScheme('roperace'),
  });
}

describe('Rope Race', () => {
  it('builds a course: a roof to swing from, everyone on the start line, the flag far away', () => {
    const s = race();
    const r = s.race!;
    expect(r).not.toBeNull();
    expect(r.goalX - r.startX).toBeGreaterThan(s.terrain.w / 2);
    for (let x = 0; x < s.terrain.w; x += 50) expect(isSolid(s.terrain, x, 5)).toBe(true);
    expect(s.tardis.every((t) => t.x === r.startX)).toBe(true);
    // Only the rope and parachute, and the rope is ready in hand.
    const ammo = s.teams[0].ammo;
    expect(ammo.bazooka).toBe(0);
    expect(ammo.rope).toBe(-1);
    expect(s.turn.weapon).toBe('rope');
    // Aimed so the first rope catches the roof ahead.
    runUntilPhase(s, 'aim');
    const t = activeTardi(s)!;
    const first = ropeTrace(s.terrain, t.x, t.y, t.facing, s.turn.aim);
    expect(first.hit).toBe(true);
    expect(first.x).toBeGreaterThan(t.x);
  });

  it('records a time when the active tardi reaches the flag, and ends the turn', () => {
    const s = race();
    runUntilPhase(s, 'aim');
    run(s, 100);
    const t = activeTardi(s)!;
    t.x = s.race!.goalX;
    t.y = s.race!.goalY;
    const ev: SimEvent[] = [];
    tick(s, EMPTY_INPUT, ev);
    const fin = ev.find((e) => e.t === 'finish');
    expect(fin).toMatchObject({ team: t.team, best: true });
    expect(s.race!.best[t.team]).toBeGreaterThanOrEqual(100);
    expect(s.race!.best[t.team]).toBeLessThan(110);
    expect(s.turn.phase).toBe('settle');
  });

  it('a dunking sends you back to the start instead of killing you, and the clock keeps running', () => {
    const s = race();
    runUntilPhase(s, 'aim');
    const t = activeTardi(s)!;
    t.x = s.race!.goalX - 300;
    t.y = s.waterY + 20;
    const timer = s.turn.timer;
    const ev = run(s, 1);
    expect(ev.some((e) => e.t === 'drown')).toBe(true);
    expect(t.alive).toBe(true);
    expect(t.x).toBe(s.race!.startX);
    expect(s.turn.phase).toBe('aim');
    expect(s.turn.timer).toBe(timer - 1);
  });

  it('ends after the set number of tries, fastest best time winning', () => {
    const s = race();
    const tries = s.teams.length * s.scheme.raceRounds;
    for (let i = 0; i < tries && s.turn.phase !== 'gameover'; i++) {
      runUntilPhase(s, 'aim');
      const t = activeTardi(s)!;
      // Team 1 is quicker.
      run(s, t.team === 1 ? 50 : 200);
      t.x = s.race!.goalX;
      t.y = s.race!.goalY;
      run(s, 1);
      runUntilPhase(s, 'start', 3000);
    }
    runUntilPhase(s, 'gameover', 3000);
    expect(s.turn.phase).toBe('gameover');
    expect(s.turn.winner).toBe(1);
    expect(s.race!.best[1]).toBeLessThan(s.race!.best[0]);
  });
});

/** The y of the first ground below the roof at x. */
function groundAt(s: WorldState, x: number): number {
  let y = 0;
  while (y < s.terrain.h && isSolid(s.terrain, x, y)) y++;
  while (y < s.terrain.h && !isSolid(s.terrain, x, y)) y++;
  return y;
}

/** The y of the underside of the roof at x. */
function roofAt(s: WorldState, x: number): number {
  let y = 0;
  while (y < s.terrain.h && isSolid(s.terrain, x, y)) y++;
  return y;
}

describe('Rope Race finish line', () => {
  it('runs across the whole cave at the start of the finish pad, well before the flag and past every mine', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = race(seed * 7919);
      const r = s.race!;
      const line = raceFinishX(r);
      expect(line).toBe(r.goalX - RACE_FINISH_BEFORE);
      expect(line).toBeGreaterThan(r.startX + s.terrain.w / 2);
      // The pad from the line to the flag is solid dry ground (the last stretch of the course), and so is the stretch under the flag.
      for (let x = line + 4; x <= r.goalX; x += 8) expect(isSolid(s.terrain, x, r.goalY + 24 + 30), `seed ${seed * 7919} x ${x}`).toBe(true);
      // A roof over it all, so the line has a top to hang from.
      expect(roofAt(s, line)).toBeGreaterThan(0);
      // No mine within 90 px of the line either.
      for (const m of s.objects.filter((o) => o.kind === 'mine')) expect(line - m.x).toBeGreaterThan(90);
    }
  });

  it('counts the moment a tardi crosses it high up on the rope, nowhere near the flag', () => {
    const s = race();
    runUntilPhase(s, 'aim');
    run(s, 100);
    const r = s.race!;
    const line = raceFinishX(r);
    const t = activeTardi(s)!;
    // Hanging in the cave a little short of the line, 45 px under the roof...
    t.x = line - 60;
    t.y = roofAt(s, line - 60) + 45;
    t.vx = 0;
    t.vy = 0;
    t.airborne = true;
    t.fallStartY = t.y;
    run(s, 1, { held: 0, pressed: 0, cmd: { t: 'weapon', id: 'rope' } });
    run(s, 1, { held: 0, pressed: 0, cmd: { t: 'aim', facing: 1, aim: Math.round(AIM_MAX * 0.55) } });
    run(s, 1, { held: BTN_FIRE, pressed: 0 });
    expect(t.rope).not.toBeNull();
    // ...it rope-swings across, and that is the finish.
    const ev: SimEvent[] = [];
    let y = t.y;
    for (let i = 0; i < 200 && !ev.some((e) => e.t === 'finish'); i++) {
      y = t.y;
      tick(s, { held: BTN_RIGHT, pressed: 0 }, ev);
    }
    const fin = ev.find((e) => e.t === 'finish');
    expect(fin).toMatchObject({ team: t.team, best: true });
    expect(t.x).toBeGreaterThanOrEqual(line);
    // Far above the flag (the old finish was within 22 px of it), and still in the air.
    expect(r.goalY - y).toBeGreaterThan(80);
    expect(Math.hypot(t.x - r.goalX, t.y - r.goalY)).toBeGreaterThan(100);
    expect(s.race!.best[t.team]).toBe(fin && fin.t === 'finish' ? fin.ticks : -1);
    expect(s.race!.best[t.team]).toBeGreaterThanOrEqual(100);
    expect(s.turn.phase).toBe('settle');
  });

  it('counts a tardi that flies across it, or walks across it, at the right tick', () => {
    // Flying across, high up, at 4 px a tick.
    const a = race();
    runUntilPhase(a, 'aim');
    run(a, 100);
    const line = raceFinishX(a.race!);
    const ta = activeTardi(a)!;
    ta.x = line - 6;
    ta.y = roofAt(a, line) + 60;
    ta.vx = 4;
    ta.vy = 0;
    ta.airborne = true;
    const ev = run(a, 5);
    const fin = ev.find((e) => e.t === 'finish');
    expect(fin).toBeDefined();
    expect(a.race!.best[ta.team]).toBeGreaterThanOrEqual(101);
    expect(a.race!.best[ta.team]).toBeLessThanOrEqual(103);
    // Walking across, on the pad, a long way from the flag.
    const b = race();
    runUntilPhase(b, 'aim');
    const tb = activeTardi(b)!;
    tb.x = line - 4;
    tb.y = groundAt(b, line - 4) - TARDI_R - 1;
    tb.airborne = true;
    const evb = run(b, 40, { held: BTN_RIGHT, pressed: 0 });
    expect(evb.some((e) => e.t === 'finish')).toBe(true);
    expect(tb.x).toBeLessThan(b.race!.goalX - 100);
  });

  it('does not count a tardi that has not crossed it, or one that goes in the water at the line', () => {
    const s = race();
    runUntilPhase(s, 'aim');
    run(s, 50);
    const r = s.race!;
    const line = raceFinishX(r);
    const t = activeTardi(s)!;
    // Just short of the line, right above the flag's height, even: not there yet.
    t.x = line - 5;
    t.y = r.goalY;
    t.vx = 0;
    t.vy = 0;
    let ev = run(s, 1);
    expect(ev.some((e) => e.t === 'finish')).toBe(false);
    expect(s.turn.phase).toBe('aim');
    // Over the line but in the water: dunked and back at the start, not finished.
    t.x = line + 30;
    t.y = s.waterY + 20;
    ev = run(s, 1);
    expect(ev.some((e) => e.t === 'finish')).toBe(false);
    expect(ev.some((e) => e.t === 'drown')).toBe(true);
    expect(t.x).toBe(r.startX);
    expect(s.race!.best[t.team]).toBe(-1);
  });

  it('still counts reaching the flag itself, as before', () => {
    const s = race();
    runUntilPhase(s, 'aim');
    run(s, 100);
    const t = activeTardi(s)!;
    t.x = s.race!.goalX;
    t.y = s.race!.goalY;
    const ev = run(s, 1);
    expect(ev.some((e) => e.t === 'finish')).toBe(true);
  });
});

describe('Rope Race ties', () => {
  it('a tie for the fastest time is a draw', () => {
    const s = race();
    const tries = s.teams.length * s.scheme.raceRounds;
    for (let i = 0; i < tries && s.turn.phase !== 'gameover'; i++) {
      runUntilPhase(s, 'aim');
      const t = activeTardi(s)!;
      run(s, 80); // everyone equally quick
      t.x = s.race!.goalX;
      t.y = s.race!.goalY;
      run(s, 1);
      runUntilPhase(s, 'start', 3000);
    }
    runUntilPhase(s, 'gameover', 3000);
    expect(s.race!.best[0]).toBe(s.race!.best[1]);
    expect(s.turn.winner).toBe(-1);
  });
});

describe('aiming', () => {
  it('starts fine and speeds up while held, and resets when let go', () => {
    const s = makeWorld();
    runUntilPhase(s, 'aim');
    const a0 = s.turn.aim;
    run(s, 1, { held: BTN_UP, pressed: 0 });
    expect(s.turn.aim - a0).toBe(2); // a nudge is a tiny step
    run(s, 59, { held: BTN_UP, pressed: 0 });
    const fast = s.turn.aim;
    run(s, 1, { held: BTN_UP, pressed: 0 });
    expect(s.turn.aim - fast).toBe(16); // full speed after about a second
    run(s, 1);
    const a1 = s.turn.aim;
    run(s, 1, { held: BTN_UP, pressed: 0 });
    expect(s.turn.aim - a1).toBe(2);
  });

  it('starts fine again when switching straight from up to down', () => {
    const s = makeWorld();
    runUntilPhase(s, 'aim');
    run(s, 60, { held: BTN_UP, pressed: 0 });
    const a = s.turn.aim;
    run(s, 1, { held: BTN_DOWN, pressed: 0 });
    expect(a - s.turn.aim).toBe(2);
  });
});

describe('Rope Race courses', () => {
  it('always have something to rope onto overhead, from the start and from anywhere on the ground', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = createWorld({ seed: seed * 7919, teams: [{ name: 'A', color: 1, cpu: false }, { name: 'B', color: 2, cpu: false }], scheme: presetScheme('roperace') });
      const t = s.terrain;
      // From the start: some upward aim, either way, catches.
      const r = s.race!;
      const catches = [1, -1].some((f) => [0.5, 0.65, 0.8, 0.95].some((a) => ropeTrace(t, r.startX, r.startY, f, Math.round(AIM_MAX * a)).hit));
      expect(catches, `seed ${seed * 7919}: nothing to rope onto from the start`).toBe(true);
      // Anywhere a tardi could stand: straight up reaches the roof.
      for (let x = 40; x < t.w - 40; x += 25) {
        let y = 0;
        while (y < t.h && t.mask[y * t.w + x]) y++; // through the roof
        while (y < s.waterY && !t.mask[y * t.w + x]) y++; // down to the ground
        if (y >= s.waterY) continue;
        const up = [1, -1].some((f) => [0.6, 0.8, 1].some((a) => ropeTrace(t, x, y - TARDI_R - 1, f, Math.round(AIM_MAX * a)).hit));
        expect(up, `seed ${seed * 7919} x ${x}`).toBe(true);
      }
    }
  });

  it('can be finished well inside the time: a simple rope-swinging bot gets round nearly every course', () => {
    const times: number[] = [];
    let stuck = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const time = ropeBot(seed * 7919);
      if (time < 0) stuck++;
      else times.push(time);
    }
    // The bot is crude (a person aims better when caught in a pit), but it
    // still gets round almost every course well inside the 60 seconds. (The
    // hard courses are meant to be hard: the CPU racer, tests/racecpu.test.ts,
    // gets round them.)
    expect(stuck).toBeLessThanOrEqual(6);
    expect(times.reduce((a, b) => a + b, 0) / times.length).toBeLessThan(25);
    // Some courses are quick, some take a lot longer: a mix of easy and hard.
    expect(Math.max(...times)).toBeGreaterThan(3 * Math.min(...times));
  });

  it('have the odd skylight: a gap in the roof to fly across', () => {
    let withSkylight = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = race(seed * 7919);
      let open = false;
      for (let x = 300; x < s.terrain.w - 300 && !open; x += 10) open = !isSolid(s.terrain, x, 2);
      if (open) withSkylight++;
    }
    expect(withSkylight).toBeGreaterThan(5);
    expect(withSkylight).toBeLessThan(40);
  });

  it('are closed at both ends, so you can\'t fly off past the flag', () => {
    const s = race();
    for (const x of [5, s.terrain.w - 5]) for (let y = 0; y < s.waterY; y += 20) expect(isSolid(s.terrain, x, y)).toBe(true);
  });
});

/** Caught somewhere: rope to the nearest bit of roof well overhead, ahead if there is one. */
function unstick(s: WorldState, t: Tardi): Command {
  for (const facing of [1, -1] as const) {
    for (const a of [1, 0.85, 0.7, 0.55]) {
      const aim = Math.round(AIM_MAX * a);
      const r = ropeTrace(s.terrain, t.x, t.y, facing, aim);
      if (r.hit && t.y - r.y > 100) return { t: 'aim', aim, facing };
    }
  }
  return { t: 'aim', aim: AIM_MAX, facing: 1 };
}

/**
 * Swings to the flag: ropes ahead at a fixed angle, swings forward, lets go on
 * the upswing and ropes again; caught somewhere, ropes straight up; on the
 * finish pad, drops and walks to the flag. Returns seconds taken, or -1.
 */
function ropeBot(seed: number): number {
  // The course itself: no mines in the way.
  const s = createWorld({ seed, teams: [{ name: 'A', color: 1, cpu: false }, { name: 'B', color: 2, cpu: false }], scheme: { ...presetScheme('roperace'), mines: 0 } });
  runUntilPhase(s, 'aim');
  const start = s.tick;
  let prevFire = false;
  let since = 0;
  let farthest = 0;
  let progressAt = 0;
  for (let i = 0; i < s.scheme.turnTime * TICK_RATE; i++) {
    const t = activeTardi(s)!;
    let input: InputFrame = EMPTY_INPUT;
    since++;
    if (t.x > farthest + 30) {
      farthest = t.x;
      progressAt = i;
    }
    const stuck = i - progressAt > 100;
    const onPad = t.x > s.race!.goalX - 180;
    if (onPad && !t.airborne) {
      input = { ...EMPTY_INPUT, held: BTN_RIGHT };
    } else if (stuck && !t.airborne && !t.rope && i % 120 < 60) {
      // Caught on a ledge: walk and hop on a bit, as a person would.
      input = { ...EMPTY_INPUT, held: BTN_RIGHT, pressed: i % 30 === 0 ? PRESS_JUMP : 0 };
    } else if (t.rope) {
      let held = BTN_RIGHT;
      if (t.rope.len > 170) held |= BTN_UP;
      const upswing = t.x > t.rope.x + 40 && t.vy < 0 && t.vx > 1.5;
      if ((upswing || onPad || since > 250 || (stuck && since > 60)) && !prevFire) held |= BTN_FIRE;
      input = { ...EMPTY_INPUT, held };
    } else if (!prevFire && (since > 6 || !t.airborne)) {
      input = { ...EMPTY_INPUT, held: BTN_FIRE, cmd: stuck ? unstick(s, t) : { t: 'aim', aim: Math.round(AIM_MAX * 0.62), facing: 1 } };
      since = 0;
    }
    prevFire = (input.held & BTN_FIRE) !== 0;
    const ev: SimEvent[] = [];
    tick(s, input, ev);
    if (ev.some((e) => e.t === 'finish')) return (s.tick - start) / TICK_RATE;
    if (s.turn.phase !== 'aim') return -1;
  }
  return -1;
}
