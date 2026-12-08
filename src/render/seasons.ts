// Seasonal events, on autopilot: the calendar. Each event comes round every
// year by itself, on fixed dates or on dates that move (Easter, Lunar New
// Year), and while it's on:
//
// - its world (render/arenas.ts, `season`) is free, and "Surprise me" picks it
//   half the time; the lobby, the menu's sky and the website say so;
// - finishing a match gets you its hat to keep (`hat`; the server grants it to
//   accounts, server/store.ts grantEventHats; signed out, kept on the device);
// - matches earn double Slime (server/store.ts earnSlime);
// - the Daily challenge is played in its world (challenge/daily.ts).
//
// All of it is free: nothing here is ever sold (Terms 5.1.2). Dates are UTC,
// like the server's. Nothing to switch on or off: add a row for a new event
// (with its world, its hat and its names translated) and a date test.
// DOM-free: the game server and the website use it too.

export type When =
  /** First and last day each year, as [month (1-12), day]. May wrap past New Year. */
  | { fixed: { from: [number, number]; to: [number, number] } }
  /** Days from Easter Sunday (Western), first and last: [-2, 1] is Good Friday to Easter Monday. */
  | { easter: [number, number] }
  /** Days from Lunar New Year's day, first and last. */
  | { lunar: [number, number] };

export interface Season {
  id: string;
  name: string;
  emoji: string;
  when: When;
  /** The free world for the event (an ARENAS id). */
  arena: string;
  /** The hat you keep for finishing a match during the event (a HATS id; its shop item is `hat:<id>`, never sold). */
  hat: string;
}

export const SEASONS: Season[] = [
  { id: 'newyear', name: 'New Year', emoji: '🎆', when: { fixed: { from: [12, 30], to: [1, 3] } }, arena: 'fireworks', hat: 'countdown' },
  { id: 'valentine', name: 'Valentine’s week', emoji: '💘', when: { fixed: { from: [2, 10], to: [2, 16] } }, arena: 'sweetheart', hat: 'heartboppers' },
  { id: 'spring', name: 'Spring blossom', emoji: '🌸', when: { fixed: { from: [3, 20], to: [4, 20] } }, arena: 'blossom', hat: 'blossomcrown' },
  { id: 'summer', name: 'Summer holidays', emoji: '🏖️', when: { fixed: { from: [7, 20], to: [8, 31] } }, arena: 'beach', hat: 'sunvisor' },
  { id: 'halloween', name: 'Spooky season', emoji: '🎃', when: { fixed: { from: [10, 20], to: [11, 2] } }, arena: 'pumpkin', hat: 'batbuddy' },
  { id: 'winter', name: 'Winter festival', emoji: '❄️', when: { fixed: { from: [12, 10], to: [12, 29] } }, arena: 'frostfair', hat: 'earmuffs' },
  // Added December 2026.
  { id: 'egghunt', name: 'Spring egg hunt', emoji: '🥚', when: { easter: [-2, 1] }, arena: 'egghunt', hat: 'paintedegg' },
  { id: 'lunar', name: 'Lunar New Year', emoji: '🏮', when: { lunar: [-1, 6] }, arena: 'lanterns', hat: 'lantern' },
  { id: 'birthday', name: 'TardiGeddon’s birthday', emoji: '🎂', when: { fixed: { from: [12, 1], to: [12, 3] } }, arena: 'birthday', hat: 'cake' },
];

/**
 * Lunar New Year's day (UTC date) by year. There's no simple sum for it, so
 * it's a table: add the next years before 2045 runs out (tests/seasons.test.ts
 * warns three years ahead).
 */
export const LUNAR_NEW_YEAR: Record<number, string> = {
  2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03',
  2031: '2031-01-23', 2032: '2032-02-11', 2033: '2033-01-31', 2034: '2034-02-19', 2035: '2035-02-08',
  2036: '2036-01-28', 2037: '2037-02-15', 2038: '2038-02-04', 2039: '2039-01-24', 2040: '2040-02-12',
  2041: '2041-02-01', 2042: '2042-01-22', 2043: '2043-02-10', 2044: '2044-01-30', 2045: '2045-02-17',
};

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

/** Easter Sunday (Western churches) in a year: the anonymous Gregorian sum. */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(utc(year, month, day));
}

/** The event's dates in a year (it starts that year), first and last day, YYYY-MM-DD; null if not known. */
export function seasonDates(s: Season, year: number): { from: string; to: string } | null {
  const w = s.when;
  if ('fixed' in w) {
    const { from, to } = w.fixed;
    const wraps = to[0] * 32 + to[1] < from[0] * 32 + from[1];
    return { from: iso(utc(year, from[0], from[1])), to: iso(utc(wraps ? year + 1 : year, to[0], to[1])) };
  }
  const day = 'easter' in w ? easterSunday(year) : LUNAR_NEW_YEAR[year];
  if (!day) return null;
  const [a, b] = 'easter' in w ? w.easter : w.lunar;
  const t = Date.parse(day + 'T00:00:00Z');
  return { from: iso(t + a * DAY), to: iso(t + b * DAY) };
}

export interface SeasonOn {
  season: Season;
  from: string;
  to: string;
}

/** Every event on today (UTC), the shortest (most special) first. */
export function seasonsOn(now: Date = new Date()): SeasonOn[] {
  const today = iso(now.getTime());
  const year = now.getUTCFullYear();
  const on: SeasonOn[] = [];
  for (const s of SEASONS) {
    for (const y of [year - 1, year]) {
      const d = seasonDates(s, y);
      if (d && d.from <= today && today <= d.to) on.push({ season: s, ...d });
    }
  }
  const length = (x: SeasonOn) => Date.parse(x.to) - Date.parse(x.from);
  return on.sort((a, b) => length(a) - length(b) || SEASONS.indexOf(a.season) - SEASONS.indexOf(b.season));
}

/**
 * The event the game shows (the lobby line, the menu's sky), if any: the most
 * special one when two overlap (the egg hunt over spring blossom).
 */
export function currentSeason(now: Date = new Date()): Season | null {
  return seasonsOn(now)[0]?.season ?? null;
}

/** The last day of this event's run that's on now (or the next one), as a UTC date. */
export function seasonEndDate(s: Season, now: Date = new Date()): Date {
  const on = seasonsOn(now).find((x) => x.season.id === s.id) ?? upcomingSeasons(now).find((x) => x.season.id === s.id);
  return new Date((on ? on.to : iso(now.getTime())) + 'T00:00:00Z');
}

/** "2 Nov": the event's last day, in English (other languages format the date themselves). */
export function seasonEnds(s: Season, now: Date = new Date()): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = seasonEndDate(s, now);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
}

/** Events on now or still to come in the next year, soonest first (the website's calendar). */
export function upcomingSeasons(now: Date = new Date()): SeasonOn[] {
  const today = iso(now.getTime());
  const until = iso(now.getTime() + 366 * DAY);
  const year = now.getUTCFullYear();
  const out: SeasonOn[] = [];
  for (const s of SEASONS) {
    for (const y of [year - 1, year, year + 1]) {
      const d = seasonDates(s, y);
      if (d && d.to >= today && d.from <= until) out.push({ season: s, ...d });
    }
  }
  // Each event once: its run on now, else its next one.
  const first = new Map<string, SeasonOn>();
  for (const x of out.sort((a, b) => a.from.localeCompare(b.from))) if (!first.has(x.season.id)) first.set(x.season.id, x);
  return [...first.values()];
}

/** Is this world one only usable in its season, and is that season on? */
export function seasonArenaOpen(arenaId: string, now: Date = new Date()): boolean {
  const s = SEASONS.find((x) => x.arena === arenaId);
  return !s || seasonsOn(now).some((x) => x.season.id === s.id);
}

/** The hats of the events on now: what finishing a match now gets you. */
export function eventHatsNow(now: Date = new Date()): string[] {
  return seasonsOn(now).map((x) => `hat:${x.season.hat}`);
}

/** Matches earn this many times the Slime now (double during any event). */
export function slimeMultiplier(now: Date = new Date()): number {
  return seasonsOn(now).length > 0 ? 2 : 1;
}
