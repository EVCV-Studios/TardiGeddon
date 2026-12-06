import { describe, expect, it } from 'vitest';
import { SCHEME_PRESETS, presetScheme } from '../src/sim/schemes';
import { DEFAULT_SCHEME } from '../src/sim/types';
import { FIELDS, RULE_GROUPS, optionFor, ruleChanges, sameAsStyle } from '../src/ui/rules';
import { TIPS, nextTip } from '../src/ui/tips';

describe('Customise: groups and what has been changed', () => {
  it('every rule sits in exactly one group', () => {
    const grouped = RULE_GROUPS.flatMap((g) => g.keys);
    expect([...grouped].sort()).toEqual(FIELDS.map((f) => f.key).sort());
    expect(new Set(grouped).size).toBe(grouped.length);
  });

  it('a style as it comes has nothing changed', () => {
    for (const p of SCHEME_PRESETS) {
      expect(ruleChanges(presetScheme(p.id), p.id), p.id).toEqual([]);
      expect(sameAsStyle(presetScheme(p.id), p.id), p.id).toBe(true);
    }
  });

  it('lists what differs from the style it started from', () => {
    const custom = { ...presetScheme('quick'), turnTime: 90, mines: 0 };
    expect(ruleChanges(custom, 'quick').map((c) => [c.field.key, c.value])).toEqual([['turnTime', '90s'], ['mines', 'None']]);
    expect(sameAsStyle(custom, 'quick')).toBe(false);
  });

  it('your own map counts as a change, and a limited arsenal is not "just Standard"', () => {
    expect(ruleChanges({ ...DEFAULT_SCHEME, customMap: 'x' }, 'standard')).toEqual([expect.objectContaining({ value: undefined })]);
    expect(ruleChanges({ ...DEFAULT_SCHEME, mapStyle: 'random' }, 'standard')).toEqual([]);
    expect(sameAsStyle({ ...DEFAULT_SCHEME, weapons: { bazooka: -1 } }, 'standard')).toBe(false);
  });

  it('shows the nearest option for a value not in the list', () => {
    const hp = FIELDS.find((f) => f.key === 'startHp')!;
    expect(hp.options[optionFor(hp, 110)][1]).toBe(100);
  });
});

describe('Did you know?', () => {
  it('waits for a match, shows each tip once, then goes quiet', () => {
    expect(nextTip({ seen: [], due: false })).toBeNull();
    expect(nextTip({ seen: [], due: true })).toBe(TIPS[0]);
    expect(nextTip({ seen: [TIPS[0].id], due: true })).toBe(TIPS[1]);
    expect(nextTip({ seen: TIPS.map((x) => x.id), due: true })).toBeNull();
  });
});
