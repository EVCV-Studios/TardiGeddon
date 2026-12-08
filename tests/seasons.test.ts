import { describe, expect, it } from 'vitest';
import {
  SEASONS,
  LUNAR_NEW_YEAR,
  easterSunday,
  seasonDates,
  seasonsOn,
  currentSeason,
  upcomingSeasons,
  seasonArenaOpen,
  eventHatsNow,
  slimeMultiplier,
} from '../src/render/seasons';
import { ARENAS } from '../src/render/arenas';
import { HATS } from '../src/render/hats';
import { PROMO_ITEMS, SHOP_ITEMS } from '../src/shop/catalog';
import { challengeWorld } from '../src/challenge/daily';
import { createWorld, hashWorld } from '../src/sim/world';

const at = (day: string) => new Date(day + 'T12:00:00Z');
const byId = (id: string) => SEASONS.find((s) => s.id === id)!;

describe('the event calendar', () => {
  it('works out Easter Sunday', () => {
    expect(easterSunday(2025)).toBe('2025-04-20');
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2028)).toBe('2028-04-16');
    expect(easterSunday(2029)).toBe('2029-04-01');
    expect(easterSunday(2030)).toBe('2030-04-21');
  });

  it('runs the egg hunt from Good Friday to Easter Monday', () => {
    expect(seasonDates(byId('egghunt'), 2027)).toEqual({ from: '2027-03-26', to: '2027-03-29' });
  });

  it('runs Lunar New Year from its eve for a week', () => {
    expect(seasonDates(byId('lunar'), 2027)).toEqual({ from: '2027-02-05', to: '2027-02-12' });
  });

  it('knows Lunar New Year at least three years ahead (add the next years to the table)', () => {
    const year = new Date().getUTCFullYear();
    for (let y = year; y <= year + 3; y++) expect(LUNAR_NEW_YEAR[y], `Lunar New Year ${y}`).toBeTruthy();
  });

  it('carries New Year over the turn of the year', () => {
    expect(currentSeason(at('2026-12-31'))?.id).toBe('newyear');
    expect(currentSeason(at('2027-01-02'))?.id).toBe('newyear');
    expect(currentSeason(at('2027-01-04'))).toBeNull();
  });

  it('holds the birthday on 1–3 December', () => {
    expect(currentSeason(at('2026-12-01'))?.id).toBe('birthday');
    expect(currentSeason(at('2026-12-03'))?.id).toBe('birthday');
    expect(currentSeason(at('2026-12-04'))).toBeNull();
  });

  it('shows the shorter event when two overlap, and both count', () => {
    // Easter 2027 falls inside spring blossom (20 Mar – 20 Apr).
    const on = seasonsOn(at('2027-03-27')).map((x) => x.season.id);
    expect(on).toEqual(['egghunt', 'spring']);
    expect(currentSeason(at('2027-03-27'))?.id).toBe('egghunt');
    expect(eventHatsNow(at('2027-03-27'))).toEqual(['hat:paintedegg', 'hat:blossomcrown']);
    expect(seasonArenaOpen('blossom', at('2027-03-27'))).toBe(true);
    expect(seasonArenaOpen('egghunt', at('2027-03-27'))).toBe(true);
    expect(seasonArenaOpen('egghunt', at('2027-04-02'))).toBe(false);
  });

  it('doubles Slime during any event only', () => {
    expect(slimeMultiplier(at('2026-12-01'))).toBe(2);
    expect(slimeMultiplier(at('2026-12-08'))).toBe(1);
    expect(slimeMultiplier(at('2027-02-07'))).toBe(2);
  });

  it('lists each event once in the coming year, soonest first', () => {
    const list = upcomingSeasons(at('2026-12-08'));
    expect(list.map((x) => x.season.id).sort()).toEqual(SEASONS.map((s) => s.id).sort());
    expect(list[0].season.id).toBe('winter');
    for (let i = 1; i < list.length; i++) expect(list[i].from >= list[i - 1].from).toBe(true);
    expect(list.find((x) => x.season.id === 'egghunt')?.from).toBe('2027-03-26');
  });

  it('gives every event its own world and a free hat that is never sold', () => {
    for (const s of SEASONS) {
      expect(ARENAS.find((a) => a.id === s.arena)?.season, s.id).toBe(s.id);
      expect(HATS.some((h) => h.id === s.hat), s.hat).toBe(true);
      expect(PROMO_ITEMS.some((i) => i.id === `hat:${s.hat}`), s.hat).toBe(true);
      expect(SHOP_ITEMS.some((i) => i.kind === 'hat' && i.ref === s.hat), s.hat).toBe(false);
    }
  });

  it('plays the Daily challenge in the event world during an event, the same for everyone', () => {
    const you = { name: 'Us', names: ['A'], cpu: false, color: 0 };
    expect(challengeWorld('targets', '2026-12-02', you).scheme?.arena).toBe('birthday');
    expect(challengeWorld('rope', '2027-03-27', you).scheme?.arena).toBe('egghunt');
    expect(challengeWorld('targets', '2026-12-08', you).scheme?.arena).toBeUndefined();
    const a = createWorld(challengeWorld('targets', '2026-12-02', you));
    const b = createWorld(challengeWorld('targets', '2026-12-02', you));
    expect(hashWorld(a)).toBe(hashWorld(b));
  });
});
