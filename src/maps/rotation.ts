// Which map a match gets when its rules leave the map random.
//
// - Map of the week: one map is featured each week (Monday to Sunday, UTC),
//   by itself from the date, the same everywhere. It comes up in about one
//   match in three and is the Daily challenge's map all week.
// - Otherwise a shuffled deck: every map once before any comes back, and never
//   the same map twice in a row.
//
// The world (sim/world.ts) is only ever told the map by name: what's picked
// here goes into the match's rules, so replays and online play stay exact.
// No DOM here: the game server uses it too (its deck lives in memory).

import { MAP_STYLES, isMapStyle, type MapStyle } from '../sim/terrain/generate';

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;
/** Monday 7 December 2026, UTC: week 0 of the rotation. */
export const ROTATION_EPOCH = Date.UTC(2026, 11, 7);

/**
 * The order maps are featured in, a week each, round and round. New maps go
 * at the end; never reorder (it would change past and planned weeks).
 */
export const FEATURE_ORDER: readonly MapStyle[] = ['volcano', 'islands', 'terraces', 'canyon', 'bridges', 'sky', 'crater', 'mainland', 'caverns', 'archipelago', 'spires'];

/** About one random match in this many is the map of the week. */
export const FEATURED_ONE_IN = 3;

/** Weeks since the rotation began (negative before it). */
export function rotationWeek(now: number): number {
  return Math.floor((now - ROTATION_EPOCH) / WEEK);
}

/** This week's featured map. */
export function featuredMap(now: number = Date.now()): MapStyle {
  const n = FEATURE_ORDER.length;
  return FEATURE_ORDER[((rotationWeek(now) % n) + n) % n];
}

/** When the featured map next changes (ms, UTC midnight on a Monday). */
export function nextFeatureChange(now: number = Date.now()): number {
  return ROTATION_EPOCH + (rotationWeek(now) + 1) * WEEK;
}

/** Where a deck keeps itself between matches (the device; or nowhere on the server). */
export interface DeckStore {
  load(): string | null;
  save(v: string): void;
}

interface DeckState {
  /** Maps still to come this time round. */
  left: MapStyle[];
  /** The map the last match got. */
  last: MapStyle | null;
}

export class MapDeck {
  private state: DeckState;

  constructor(
    private store: DeckStore | null = null,
    /** 0 ≤ r < 1. Picking a map is outside the sim, so any randomness will do. */
    private rand: () => number = Math.random,
    /** The maps it deals (all of them, unless someone playing has an older app: server/olderApps.ts). */
    private maps: readonly MapStyle[] = MAP_STYLES.map((m) => m.id),
  ) {
    this.state = { left: [], last: null };
    try {
      const raw = store?.load();
      const v = raw ? (JSON.parse(raw) as Partial<DeckState>) : null;
      if (v && Array.isArray(v.left)) this.state.left = v.left.filter(isMapStyle);
      if (v && isMapStyle(v.last)) this.state.last = v.last;
    } catch {
      /* a broken saved deck: start a fresh one */
    }
  }

  /** The map for the next match. */
  next(now: number = Date.now()): MapStyle {
    const week = featuredMap(now);
    let pick: MapStyle;
    if (this.maps.includes(week) && week !== this.state.last && this.rand() * FEATURED_ONE_IN < 1) {
      pick = week;
      // It's been played: no need for the deck to bring it round again soon.
      this.state.left = this.state.left.filter((m) => m !== week);
    } else {
      if (this.state.left.length === 0) this.state.left = this.shuffled();
      // Never the same map twice in a row, even across the end of a round.
      let i = this.state.left.findIndex((m) => m !== this.state.last);
      if (i < 0) {
        this.state.left = this.shuffled().filter((m) => m !== this.state.last);
        i = 0;
      }
      pick = this.state.left.splice(i, 1)[0];
    }
    this.state.last = pick;
    try {
      this.store?.save(JSON.stringify(this.state));
    } catch {
      /* not kept: the next match starts a new deck */
    }
    return pick;
  }

  private shuffled(): MapStyle[] {
    const a: MapStyle[] = [...this.maps];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

/** True when these rules leave the map to the rotation (not named, not drawn in the editor, not a race course). */
export function mapLeftRandom(scheme: { mapStyle?: string; customMap?: string; race?: boolean }): boolean {
  return !scheme.race && !scheme.customMap && !isMapStyle(scheme.mapStyle);
}

/** Before this day the Daily challenge kept its old map order, so a day's map never changes once played. */
export const DAILY_ROTATION_FROM = '2026-12-14';

/** The Daily challenge's map for a day (YYYY-MM-DD, UTC). */
export function dailyMap(day: string, seed: number): MapStyle {
  if (day < DAILY_ROTATION_FROM) return MAP_STYLES.slice(0, 7)[(seed >>> 0) % 7].id;
  return featuredMap(Date.parse(day + 'T12:00:00Z'));
}
