import { describe, expect, it } from 'vitest';
import { BIG_HIT, LONG_SHOT, MEDAL_IDS, MedalWatch } from '../src/stats/medals';
import { carryOn, champion, recordWin } from '../src/stats/series';
import { challengeShareText } from '../src/ui/challenge';
import type { SimEvent, WorldState } from '../src/sim/types';
import { makeWorld } from './helpers';

function setup() {
  const s: WorldState = makeWorld();
  const team = s.turn.teamIdx;
  const me = s.tardis.find((t) => t.id === s.turn.activeTardi)!;
  const mates = s.tardis.filter((t) => t.team === team);
  const them = s.tardis.filter((t) => t.team !== team);
  for (const t of them) t.x = me.x + 100;
  const watch = new MedalWatch();
  const see = (...e: SimEvent[]) => watch.add(s, e).map((m) => m.id);
  const fire = (weapon = 'bazooka') => see({ t: 'fire', weapon, x: me.x, y: me.y });
  return { s, team, me, mates, them, watch, see, fire };
}

describe('medals', () => {
  it('gives a long shot for hitting someone far off, but not for homing or a strike', () => {
    for (const [weapon, want] of [['bazooka', ['longshot']], ['homing', []], ['airstrike', []]] as const) {
      const { me, them, see, fire } = setup();
      them[0].x = me.x + LONG_SHOT + 5;
      fire(weapon);
      expect(see({ t: 'damage', id: them[0].id, amount: 10 })).toEqual(want);
    }
    const near = setup();
    near.fire();
    expect(near.see({ t: 'damage', id: near.them[0].id, amount: 10 })).toEqual([]);
  });

  it('measures from where everyone stood when the shot was fired', () => {
    const { me, them, see, fire } = setup();
    fire();
    them[0].x = me.x + LONG_SHOT * 2; // knocked a long way
    expect(see({ t: 'damage', id: them[0].id, amount: 10 })).toEqual([]);
  });

  it('gives a double pop, into the drink and a big hit once each a turn', () => {
    const { them, see, fire, watch, team } = setup();
    fire();
    expect(see({ t: 'damage', id: them[0].id, amount: BIG_HIT })).toEqual(['bighit']);
    expect(see({ t: 'death', id: them[0].id })).toEqual([]);
    expect(see({ t: 'drown', id: them[1].id })).toEqual(['double', 'drink']);
    expect(see({ t: 'drown', id: them[2].id })).toEqual([]);
    expect(watch.earned.map((m) => m.team)).toEqual([team, team, team]);
  });

  it('calls an own goal for popping your own, or hurting your team badly', () => {
    const a = setup();
    a.fire();
    expect(a.see({ t: 'damage', id: a.mates[0].id, amount: 12 })).toEqual([]);
    expect(a.see({ t: 'damage', id: a.mates[1].id, amount: 12 })).toEqual(['owngoal']);
    const b = setup();
    expect(b.see({ t: 'drown', id: b.me.id })).toEqual(['owngoal']); // walked in
  });

  it('gives nothing for poison, the rising sea, or what happens before a shot', () => {
    const { s, them, mates, see } = setup();
    expect(see({ t: 'turnStart', team: s.turn.teamIdx, tardi: 0 }, { t: 'waterRise', y: 500 }, { t: 'damage', id: them[0].id, amount: 99 })).toEqual([]);
    expect(see({ t: 'drown', id: them[0].id }, { t: 'drown', id: them[1].id }, { t: 'drown', id: mates[0].id })).toEqual([]);
  });

  it('gives nothing in a race or practice', () => {
    const { s, them, see, fire } = setup();
    s.practice = { x: 0, y: 0, popped: 0 };
    fire();
    expect(see({ t: 'drown', id: them[0].id })).toEqual([]);
  });

  it('has a name for every medal', () => {
    expect(MEDAL_IDS.length).toBe(5);
  });
});

describe('best of three', () => {
  it('goes to the first with two games; draws count for nobody', () => {
    let wins = recordWin(undefined, 2, 0);
    wins = recordWin(wins, 2, -1);
    wins = recordWin(wins, 2, 1);
    expect(wins).toEqual([1, 1]);
    expect(champion(wins)).toBe(-1);
    expect(carryOn(wins)).toEqual([1, 1]);
    wins = recordWin(wins, 2, 1);
    expect(champion(wins)).toBe(1);
    expect(carryOn(wins)).toBeUndefined();
  });
});

describe('sharing a daily result', () => {
  it('shows how it went and nothing about the map', () => {
    const text = challengeShareText('targets', '2026-12-06', { value: 6, ticks: 9120 });
    expect(text.split('\n')).toEqual(['TardiGeddon · 🎯 Target Smash · 2026-12-06', '🟩🟩🟩🟩🟩🟩⬜⬜', '6 / 8 targets in 182.4s', 'https://tardigeddon.com/play/']);
    expect(challengeShareText('rope', '2026-12-06', { value: 2068, ticks: 3000 })).toContain('41.36s');
  });
});
