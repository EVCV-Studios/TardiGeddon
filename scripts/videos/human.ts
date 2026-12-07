// A "person at the controls" for recorded matches: the CPU still works out the
// shot, but around it this player does what people do: takes uneven time,
// strolls about, flicks through weapons, fiddles with the aim and runs for
// cover after firing. It only presses buttons, so its matches are ordinary
// replays. For video footage (record.ts); never part of the game.
//
// Uses Math.random: the recorder seeds it, so a match comes out the same again.

import { activeTardi, cloneWorld, tick } from '../../src/sim/world';
import { CpuPlayer, walkTo } from '../../src/ai/cpu';
import { WEAPONS } from '../../src/sim/weapons';
import { BTN_DOWN, BTN_LEFT, BTN_RIGHT, BTN_UP, EMPTY_INPUT, PRESS_JUMP, TICK_RATE, type InputFrame, type Phase, type SimEvent, type WorldState } from '../../src/sim/types';
import type { CpuSkill } from '../../src/ai/skills';

export interface Persona {
  /** How well they shoot. */
  skill: CpuSkill;
  /** How long they take over things (1 = usual). */
  pace: number;
  /** 0..1: how much they stroll about, browse weapons and fiddle. */
  fidget: number;
}

type Action = (s: WorldState) => InputFrame[];

const chance = (p: number) => Math.random() < p;
const between = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
const idle = (n: number): InputFrame[] => Array.from({ length: n }, () => EMPTY_INPUT);
const hold = (held: number, n: number): InputFrame[] => Array.from({ length: n }, () => ({ held, pressed: 0 }));

export class HumanPlayer {
  private readonly cpu: CpuPlayer;
  private turn = -1;
  private queue: InputFrame[] = [];
  private queuePhase: Phase = 'aim';
  private actions: Action[] = [];
  private fled = false;
  private fiddled = false;

  constructor(readonly persona: Persona) {
    this.cpu = new CpuPlayer(persona.skill, Infinity);
  }

  next(s: WorldState): InputFrame {
    const { phase, turnNumber } = s.turn;
    if (turnNumber !== this.turn) {
      this.turn = turnNumber;
      this.queue = [];
      this.fled = false;
      this.fiddled = false;
      this.actions = this.plan(s);
    }
    // Whatever was being done is over once the turn has moved on.
    if (this.queue.length && phase !== this.queuePhase) this.queue = [];
    if (this.queue.length) return this.queue.shift()!;
    if (phase === 'retreat') {
      if (!this.fled && !s.race) {
        this.fled = true;
        return this.start(s, this.flee(s));
      }
      return this.cpu.next(s);
    }
    if (phase !== 'aim') return EMPTY_INPUT;
    const t = activeTardi(s);
    if (!t || t.airborne) return this.cpu.next(s);
    while (this.actions.length) {
      // Never dawdle so long that there's no time left to shoot.
      if (s.turn.timer < s.scheme.turnTime * TICK_RATE * 0.65) {
        this.actions = [];
        break;
      }
      const frames = this.actions.shift()!(s);
      if (frames.length) return this.start(s, frames);
    }
    const f = this.cpu.next(s);
    // Just lined up: nudge off and back again, as a person second-guesses.
    if (f.cmd?.t === 'aim' && !this.fiddled && !s.race && !t.rope && s.turn.weapon !== 'rope' && s.turn.timer > 8 * TICK_RATE && chance(0.35 + 0.5 * this.persona.fidget)) {
      this.fiddled = true;
      const [first, then] = chance(0.5) ? [BTN_UP, BTN_DOWN] : [BTN_DOWN, BTN_UP];
      const n = between(4, 16);
      this.queue = [...idle(between(6, 20)), ...hold(first, n), ...idle(between(8, 30)), ...hold(then, between(2, n)), ...idle(between(5, 25)), f];
      this.queuePhase = 'aim';
    }
    return f;
  }

  private start(s: WorldState, frames: InputFrame[]): InputFrame {
    this.queue = frames;
    this.queuePhase = s.turn.phase;
    return this.queue.shift() ?? EMPTY_INPUT;
  }

  /** A pause: usually a second or two, now and then much longer. */
  private think(): InputFrame[] {
    if (chance(0.03)) return idle(between(5, 9) * TICK_RATE);
    // Squaring the roll leans it towards the short end.
    const r = Math.random();
    return idle(Math.round((15 + r * r * 220) * this.persona.pace));
  }

  /** What this turn starts with, before getting down to the shot. */
  private plan(s: WorldState): Action[] {
    const out: Action[] = [() => this.think()];
    // A race is against the clock: look at the course, then go.
    if (s.race) return out;
    const f = this.persona.fidget;
    if (chance(0.6 * f)) out.push((w) => this.stroll(w), () => this.think());
    if (chance(0.7 * f)) out.push((w) => this.browse(w));
    if (chance(0.6 * f)) out.push(() => [...hold(chance(0.5) ? BTN_UP : BTN_DOWN, between(8, 40)), ...idle(between(10, 40))]);
    return out;
  }

  /** A short walk, only if it's safe (rehearsed on a copy of the world). */
  private stroll(s: WorldState): InputFrame[] {
    if (!s.scheme.movement) return [];
    const first: 1 | -1 = chance(0.5) ? 1 : -1;
    for (const dir of [first, -first as 1 | -1]) {
      const m = walkTo(s, dir, between(22, 55));
      if (m && m.hurt === 0) return m.frames;
    }
    return [];
  }

  /** Flick through a few weapons before settling. */
  private browse(s: WorldState): InputFrame[] {
    const ammo = s.teams[s.turn.teamIdx].ammo;
    const ids = Object.keys(ammo).filter((id) => ammo[id] !== 0 && WEAPONS[id] && !WEAPONS[id].hidden);
    if (ids.length < 2) return [];
    const out: InputFrame[] = [];
    for (let i = between(1, 3); i > 0; i--) {
      out.push({ held: 0, pressed: 0, cmd: { t: 'weapon', id: ids[between(0, ids.length - 1)] } }, ...idle(Math.round(between(18, 60) * this.persona.pace)));
    }
    return out;
  }

  /** After firing: get out of the way, if some way of moving ends no worse than standing still. */
  private flee(s: WorldState): InputFrame[] {
    if (!s.scheme.movement || chance(0.12)) return [];
    const react = idle(between(6, 22));
    const still = outcome(s, react);
    const options: { frames: InputFrame[]; score: number }[] = [];
    for (const held of [BTN_LEFT, BTN_RIGHT]) {
      for (const ticks of [25, 55, 100]) {
        for (const jump of [false, true]) {
          const frames = [...react, ...(jump ? [{ held, pressed: PRESS_JUMP }] : []), ...hold(held, ticks)];
          const o = outcome(s, frames);
          if (o.health >= 0 && o.health >= still.health) options.push({ frames, score: (o.health - still.health) * 20 + o.clear + Math.random() * 60 });
        }
      }
    }
    options.sort((a, b) => b.score - a.score);
    return options[0]?.frames ?? [];
  }
}

/** Press `frames` on a copy of the world and let it play out: the shooter's health (-1: gone) and distance from the nearest blast. */
function outcome(s0: WorldState, frames: InputFrame[]): { health: number; clear: number } {
  const s = cloneWorld(s0);
  const me = activeTardi(s)!;
  const turnNo = s.turn.turnNumber;
  const events: SimEvent[] = [];
  const blasts: { x: number; y: number }[] = [];
  for (let i = 0; i < 500 && s.turn.phase !== 'gameover' && s.turn.turnNumber === turnNo; i++) {
    tick(s, frames[i] ?? EMPTY_INPUT, events);
    for (const e of events) if (e.t === 'explosion') blasts.push(e);
    events.length = 0;
  }
  const health = me.alive && me.y < s.waterY - 12 ? Math.max(0, me.hp - me.pendingDmg) : -1;
  const clear = blasts.length ? Math.min(300, ...blasts.map((b) => Math.hypot(me.x - b.x, me.y - b.y))) : 150;
  return { health, clear };
}
