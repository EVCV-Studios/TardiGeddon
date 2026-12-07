// Where shots flew: the path of every projectile this turn, and each team's
// last shot, shown faintly on its next turn so the aim can be corrected.
// Only remembers positions it reads from the state (no DOM, no Pixi), so the
// renderer draws it and tests can run it against the real sim.

import type { SimEvent, WorldState } from '../sim/types';

export interface Point {
  x: number;
  y: number;
}

export interface Trail {
  /** The projectile's id. */
  id: number;
  /** The team that fired it (its colour tints the trail). */
  team: number;
  points: Point[];
  /** Where it went off or splashed, once it has. */
  end: Point | null;
}

/** Ticks between the points kept (50 a second, so 25 points a second). */
const SAMPLE = 2;
/** Most points in one trail: older ones drop off the tail. */
export const MAX_POINTS = 160;
/** Most trails kept for a turn (showers drop dozens of bits). */
export const MAX_TRAILS = 40;
/** How close to a trail's last point a blast or splash must be to be where it ended. */
const END_REACH = 70;

export class ShotTrails {
  /** This turn's trails, oldest first. */
  current: Trail[] = [];
  private last = new Map<number, Trail[]>();
  private turn = -1;
  private team = -1;
  private live = new Map<number, Trail>();
  private ticks = 0;
  private charge: number | null = null;
  private powers = new Map<number, number>();

  /** Call once before every sim tick. */
  record(s: WorldState): void {
    this.ticks++;
    // The power a throw left at: the last value seen before charging stopped.
    if (s.turn.charging) this.charge = s.turn.power;
    else if (this.charge !== null) {
      this.powers.set(this.team, this.charge);
      this.charge = null;
    }
    if (s.turn.turnNumber !== this.turn) {
      this.keep();
      this.current = [];
      this.live.clear();
      this.turn = s.turn.turnNumber;
      this.team = s.turn.teamIdx;
    }
    for (const p of s.projectiles) {
      let trail = this.live.get(p.id);
      if (!trail) {
        if (this.current.length >= MAX_TRAILS) continue;
        trail = { id: p.id, team: this.team, points: [{ x: p.x, y: p.y }], end: null };
        this.live.set(p.id, trail);
        this.current.push(trail);
      } else if ((this.ticks + p.id) % SAMPLE === 0) {
        trail.points.push({ x: p.x, y: p.y });
        if (trail.points.length > MAX_POINTS) trail.points.shift();
      }
    }
  }

  /** Mark where shots ended, from the tick's events. */
  events(events: readonly SimEvent[], waterY: number): void {
    for (const e of events) {
      if (e.t !== 'explosion' && e.t !== 'splash') continue;
      const at = { x: e.x, y: e.t === 'splash' ? waterY : e.y };
      let best: Trail | null = null;
      let bestD = END_REACH * END_REACH;
      for (const trail of this.current) {
        if (trail.end) continue;
        const p = trail.points[trail.points.length - 1];
        const d = (p.x - at.x) * (p.x - at.x) + (p.y - at.y) * (p.y - at.y);
        if (d <= bestD) {
          best = trail;
          bestD = d;
        }
      }
      if (best) best.end = at;
    }
  }

  /** The team's last shot from an earlier turn (none if it hasn't fired). */
  lastShot(team: number): readonly Trail[] {
    return this.last.get(team) ?? [];
  }

  /** The power (0..1000) of the team's last throw, if it has thrown. */
  lastPower(team: number): number | null {
    return this.powers.get(team) ?? null;
  }

  /** The turn is over: if it fired anything, that's now the team's last shot. */
  private keep(): void {
    if (this.current.length) this.last.set(this.team, this.current);
  }
}
