// Medals for great (and terrible) shots, called out as they happen and listed
// at the end of the match. Worked out from the sim's events, like the tally
// (tally.ts), so nothing about a match changes and nothing is stored. DOM-free.

import type { SimEvent, WorldState } from '../sim/types';
import { WEAPONS } from '../sim/weapons';
import { tk } from '../i18n/tk';

export const MEDAL_IDS = ['longshot', 'double', 'bighit', 'drink', 'owngoal'] as const;
export type MedalId = (typeof MEDAL_IDS)[number];

export const MEDALS: Record<MedalId, { icon: string; name: string }> = {
  longshot: { icon: '🔭', name: tk('Long shot') },
  double: { icon: '✌️', name: tk('Double pop') },
  bighit: { icon: '💥', name: tk('Big hit') },
  drink: { icon: '🌊', name: tk('Into the drink') },
  // Drawn by the HUD instead: our own tardi hiding its eyes (ui/mascot.ts oopsSvg); this is only a fallback.
  owngoal: { icon: '🤦', name: tk('Own goal') },
};

export interface Medal {
  id: MedalId;
  /** Whose turn it was. */
  team: number;
}

/** How far off (world pixels) a hit has to be from where you fired. */
export const LONG_SHOT = 700;
/** Damage to other teams in one turn. */
export const BIG_HIT = 80;
/** Damage to your own team in one turn. */
export const OWN_GOAL = 20;

interface Turn {
  number: number;
  /** The sea rose as this turn began (sudden death): it takes tardigrades by itself. */
  rose: boolean;
  fired: boolean;
  /** Where an aimed shot was fired from, and where everyone stood then. */
  from: { x: number; y: number; at: Map<number, { x: number; y: number }> } | null;
  damage: number;
  own: number;
  pops: number;
  got: Set<MedalId>;
}

const fresh = (number: number, rose = false): Turn => ({ number, rose, fired: false, from: null, damage: 0, own: 0, pops: 0, got: new Set() });

export class MedalWatch {
  /** Every medal of the match so far, in order. */
  readonly earned: Medal[] = [];
  private turn = fresh(-1);

  /** Feed the events from one tick (call after tick()); returns the medals just earned. */
  add(s: WorldState, events: readonly SimEvent[]): Medal[] {
    // Races and practice aren't fights.
    if (s.race || s.practice) return [];
    // A turn starting: poison and the rising sea are nobody's doing.
    if (events.some((e) => e.t === 'turnStart')) {
      this.turn = fresh(s.turn.turnNumber, events.some((e) => e.t === 'waterRise'));
      return [];
    }
    if (this.turn.number !== s.turn.turnNumber) this.turn = fresh(s.turn.turnNumber);
    const turn = this.turn;
    const team = s.turn.teamIdx;
    const won: Medal[] = [];
    const award = (id: MedalId) => {
      if (turn.got.has(id)) return;
      turn.got.add(id);
      const m = { id, team };
      this.earned.push(m);
      won.push(m);
    };
    for (const e of events) {
      if (e.t === 'fire') {
        turn.fired = true;
        const def = WEAPONS[e.weapon];
        const aimed = def?.kind === 'hitscan' || (def?.kind === 'charge' && !def.projectile?.homing);
        const me = s.tardis.find((t) => t.id === s.turn.activeTardi);
        turn.from = aimed && me ? { x: me.x, y: me.y, at: new Map(s.tardis.map((t) => [t.id, { x: t.x, y: t.y }])) } : null;
        continue;
      }
      if (e.t !== 'damage' && e.t !== 'death' && e.t !== 'drown') continue;
      const victim = s.tardis.find((t) => t.id === e.id);
      if (!victim) continue;
      if (victim.team === team) {
        if (turn.rose && !turn.fired) continue;
        if (e.t === 'damage') turn.own += e.amount;
        if (e.t !== 'damage' || turn.own >= OWN_GOAL) award('owngoal');
        continue;
      }
      // Anything that happens to the others before a shot isn't yours.
      if (!turn.fired) continue;
      if (e.t === 'damage') {
        turn.damage += e.amount;
        if (turn.damage >= BIG_HIT) award('bighit');
      } else {
        if (++turn.pops >= 2) award('double');
        if (e.t === 'drown') award('drink');
      }
      const then = turn.from?.at.get(victim.id);
      if (then) {
        const dx = then.x - turn.from!.x;
        const dy = then.y - turn.from!.y;
        if (dx * dx + dy * dy >= LONG_SHOT * LONG_SHOT) award('longshot');
      }
    }
    return won;
  }
}
