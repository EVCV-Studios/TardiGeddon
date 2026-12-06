// The Customise panel's rules, as data: each editable field, the plain group
// it sits in, and what has been changed from the game style it started from.

import { presetScheme } from '../sim/schemes';
import type { Scheme } from '../sim/types';
import { MAP_STYLES } from '../sim/terrain/generate';
import { tk } from '../i18n/tk';

/** Editable fields in the Customise panel. */
export interface Field {
  key: keyof Scheme;
  label: string;
  options: [string, number | boolean | string][];
  /** What it means, on hover. */
  hint?: string;
  /** Only shown for Rope Race rules. */
  raceOnly?: boolean;
}

export const FIELDS: Field[] = [
  {
    key: 'raceRounds',
    label: tk('Goes each'),
    options: [['1', 1], ['2', 2], ['3', 3], ['5', 5]],
    hint: tk('Rope Race: how many goes each team gets. The best time of all its goes counts.'),
    raceOnly: true,
  },
  { key: 'tardisPerTeam', label: tk('Tardigrades per team'), options: [['2', 2], ['3', 3], ['4', 4]] },
  { key: 'turnTime', label: tk('Turn time'), options: [[tk('20s'), 20], [tk('30s'), 30], [tk('45s'), 45], [tk('60s'), 60], [tk('90s'), 90]] },
  { key: 'roundTime', label: tk('Sudden death after'), options: [[tk('3 min'), 3], [tk('5 min'), 5], [tk('10 min'), 10], [tk('15 min'), 15], [tk('20 min'), 20]] },
  { key: 'startHp', label: tk('Starting health'), options: [['50', 50], ['60', 60], ['100', 100], ['150', 150], ['200', 200]] },
  { key: 'mines', label: tk('Mines'), options: [[tk('None'), 0], [tk('Few'), 4], [tk('Normal'), 8], [tk('Lots'), 16]] },
  { key: 'drums', label: tk('Brine drums'), options: [[tk('None'), 0], [tk('Few'), 3], [tk('Lots'), 8]] },
  { key: 'crateChance', label: tk('Crates'), options: [[tk('Off'), 0], [tk('Rare'), 0.25], [tk('Normal'), 0.5], [tk('Every turn'), 1]] },
  { key: 'supers', label: tk('Superweapons'), options: [[tk('Crates only'), 0], [tk('1 each'), 1]] },
  { key: 'windMax', label: tk('Wind'), options: [[tk('Off'), 0], [tk('Light'), 0.5], [tk('Normal'), 1]] },
  { key: 'fallDamage', label: tk('Fall damage'), options: [[tk('On'), true], [tk('Off'), false]] },
  {
    key: 'friendlyFire',
    label: tk('Friendly fire'),
    options: [[tk('On'), true], [tk('Off'), false]],
    hint: tk('On: your own weapons can hurt your own team, and you. Off: they only hurt the other teams.'),
  },
  { key: 'movement', label: tk('Walking'), options: [[tk('On'), true], [tk('Off (Artillery)'), false]] },
  {
    key: 'mapStyle',
    label: tk('Map'),
    options: [[tk('Surprise me'), 'random'], ...MAP_STYLES.map((m): [string, string] => [m.name, m.id])],
    hint: tk('What kind of land you fight on. Surprise me picks a different one every match.'),
  },
  {
    key: 'armour',
    label: tk('Armour'),
    options: [[tk('None'), 0], [tk('Light'), 25], [tk('Heavy'), 50]],
    hint: tk('Armour plates take every hit until they are used up; only then does health go down.'),
  },
  {
    key: 'aimGuide',
    label: tk('Shot path guide'),
    options: [[tk('Off'), 0], [tk('Short'), 1], [tk('Full'), 2]],
    hint: tk('While you charge a shot, dots show where it will fly (wind included). Short shows the start of the path; Full shows all of it.'),
  },
  {
    key: 'weather',
    label: tk('Weather'),
    options: [[tk('On'), true], [tk('Off'), false]],
    hint: tk('Rain, snow, sunshine and fog. Very rarely, a tornado throws every tardigrade somewhere new.'),
  },
];

export const RULE_GROUPS: { name: string; keys: (keyof Scheme)[] }[] = [
  { name: tk('Teams'), keys: ['tardisPerTeam', 'startHp', 'armour', 'movement', 'friendlyFire'] },
  { name: tk('Rules'), keys: ['raceRounds', 'turnTime', 'roundTime', 'windMax', 'fallDamage', 'aimGuide'] },
  { name: tk('Weapons and hazards'), keys: ['supers', 'crateChance', 'mines', 'drums'] },
  { name: tk('Map'), keys: ['mapStyle', 'weather'] },
];

/** Which of a field's options shows this value (the nearest, for a number not in the list). */
export function optionFor(f: Field, value: Scheme[keyof Scheme]): number {
  let best = 0;
  f.options.forEach(([, v], i) => {
    if (typeof v === 'number' && typeof value === 'number') {
      if (Math.abs(v - value) < Math.abs((f.options[best][1] as number) - value)) best = i;
    } else if (v === value) best = i;
  });
  return best;
}

const mapOf = (s: Scheme) => s.customMap ?? s.mapStyle ?? 'random';

/** The rules that differ from the game style `base`: the field, and what it is now (undefined: your own map). */
export function ruleChanges(custom: Scheme, base: string): { field: Field; value: string | undefined }[] {
  const from = presetScheme(base);
  return FIELDS.filter((f) => !f.raceOnly || custom.race)
    .filter((f) => (f.key === 'mapStyle' ? mapOf(custom) !== mapOf(from) : custom[f.key] !== from[f.key]))
    .map((field) => ({ field, value: field.key === 'mapStyle' && custom.customMap ? undefined : field.options[optionFor(field, field.key === 'mapStyle' ? mapOf(custom) : custom[field.key])][0] }));
}

/** Nothing at all differs from the style (so "Custom" can go back to being it). */
export const sameAsStyle = (custom: Scheme, base: string): boolean => {
  const from = presetScheme(base);
  return ruleChanges(custom, base).length === 0 && custom.race === from.race && JSON.stringify(custom.weapons) === JSON.stringify(from.weapons);
};
