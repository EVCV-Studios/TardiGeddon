import { describe, expect, it } from 'vitest';
import { ageAllowsShareReward, isShareKind, shareRewardItem, shareRewardState, SHARE_KINDS, SHARE_REWARDS } from '../src/shop/shareRewards';
import { coinRules, type AgeSignal } from '../src/shop/ageSignals';
import { PRIZE_ITEMS, PROMO_ITEMS, PROMOS, SHOP_ITEMS, canUse, itemFor, prizeLook, promoItem, shopItem } from '../src/shop/catalog';
import { HATS } from '../src/render/hats';
import { AIM_STYLES } from '../src/render/cosmetics';
import { bestShotDamage, shareText, shotText } from '../src/ui/share';
import { makeWorld } from './helpers';
import type { TeamTally } from '../src/stats/tally';

const tally = (o: Partial<TeamTally> = {}): TeamTally => ({ popped: 0, damage: 0, selfDamage: 0, selfPopped: 0, shots: 0, bestTurn: 0, ...o });

// Earn a look by sharing (docs/SHOP_REWORK.md §4): two looks ever, never sold, looks only.
describe('the two share looks', () => {
  it('are one look each, in the promo list and never in the Shop', () => {
    expect(SHARE_KINDS).toEqual(['card', 'shot']);
    expect(shareRewardItem('card')).toBe('hat:loudhailer');
    expect(shareRewardItem('shot')).toBe('aim:flashbulb');
    for (const id of Object.values(SHARE_REWARDS)) {
      const item = promoItem(id)!;
      expect(item, id).toBeDefined();
      expect(shopItem(id)).toBeUndefined();
      expect(SHOP_ITEMS.some((i) => i.id === id)).toBe(false);
      // No price of any kind: not coins, not Slime.
      expect(item.coins).toBeUndefined();
      expect(item.slime).toBeUndefined();
      expect(item.blurb).toMatch(/Never sold/);
      // Not a prize the owner can hand out, not a promo code's look: only a tap on Share gives them.
      expect(prizeLook(id)).toBeUndefined();
      expect(PRIZE_ITEMS).not.toContain(id);
      expect(PROMOS.some((p) => p.items.includes(id))).toBe(false);
    }
  });

  it('are drawn: a hat and an aim style that exist, locked until owned', () => {
    expect(HATS.some((h) => h.id === 'loudhailer')).toBe(true);
    expect(AIM_STYLES.some((a) => a.id === 'flashbulb')).toBe(true);
    expect(PROMO_ITEMS.filter((i) => Object.values(SHARE_REWARDS).includes(i.id)).map((i) => i.kind).sort()).toEqual(['aim', 'hat']);
    expect(itemFor('hat', 'loudhailer')?.id).toBe('hat:loudhailer');
    expect(canUse('hat', 'loudhailer', [])).toBe(false);
    expect(canUse('hat', 'loudhailer', ['hat:loudhailer'])).toBe(true);
    expect(canUse('aim', 'flashbulb', [])).toBe(false);
    expect(canUse('aim', 'flashbulb', ['aim:flashbulb'])).toBe(true);
  });

  it('only knows the two kinds of share, never an item id', () => {
    expect(isShareKind('card')).toBe(true);
    expect(isShareKind('shot')).toBe(true);
    for (const bad of ['hat:loudhailer', 'both', 'toString', '__proto__', '', 1, null, undefined, {}, ['card']]) expect(isShareKind(bad)).toBe(false);
  });
});

describe('who is offered a share look', () => {
  const signedIn = { signedIn: true, owned: [] as string[], age: null };

  it('needs an account, and earns once', () => {
    expect(shareRewardState('card', { ...signedIn, signedIn: false })).toBe('signin');
    expect(shareRewardState('card', signedIn)).toBe('earn');
    expect(shareRewardState('card', { ...signedIn, owned: ['hat:loudhailer'] })).toBe('got');
    // Each look is its own: owning one doesn't earn or block the other.
    expect(shareRewardState('shot', { ...signedIn, owned: ['hat:loudhailer'] })).toBe('earn');
    expect(shareRewardState('shot', { ...signedIn, owned: ['aim:flashbulb'] })).toBe('got');
  });

  it('is for adults: not offered when the store says under 18, or can’t say, in the phone apps', () => {
    for (const [lower, upper] of [[0, 12], [13, 15], [16, 17]]) {
      const age: AgeSignal = { status: 'shared', lower, upper };
      expect(ageAllowsShareReward(age), `${lower}-${upper}`).toBe(false);
      expect(shareRewardState('card', { ...signedIn, age })).toBe('none');
      expect(shareRewardState('shot', { ...signedIn, age })).toBe('none');
      expect(shareRewardState('card', { signedIn: false, owned: [], age })).toBe('none');
    }
    // A parent has not approved this version, the store wants the age confirmed, or the answer failed.
    expect(ageAllowsShareReward({ status: 'shared', lower: 13, upper: 15, change: 'approved' })).toBe(false);
    expect(ageAllowsShareReward({ status: 'shared', lower: 18, change: 'pending' })).toBe(false);
    expect(ageAllowsShareReward({ status: 'shared', lower: 18, change: 'declined' })).toBe(false);
    expect(ageAllowsShareReward({ status: 'verification_required' })).toBe(false);
    expect(ageAllowsShareReward({ status: 'error', message: 'timeout' })).toBe(false);
    // Adults (18 and over has no upper bound), players who share nothing, and the website (no signal at all).
    expect(ageAllowsShareReward({ status: 'shared', lower: 18 })).toBe(true);
    expect(ageAllowsShareReward({ status: 'shared', lower: 18, change: 'approved' })).toBe(true);
    expect(ageAllowsShareReward({ status: 'not_shared' })).toBe(true);
    expect(ageAllowsShareReward(null)).toBe(true);
  });

  it('is never looser than the coin shop: whatever blocks coins blocks this', () => {
    const signals: (AgeSignal | null)[] = [
      null,
      { status: 'not_shared' },
      { status: 'verification_required' },
      { status: 'error' },
      { status: 'shared', lower: 18 },
      { status: 'shared', lower: 16, upper: 17 },
      { status: 'shared', lower: 18, change: 'pending' },
      { status: 'shared', lower: 18, change: 'declined' },
    ];
    for (const s of signals) {
      if (coinRules(s).blocked) expect(ageAllowsShareReward(s), JSON.stringify(s)).toBe(false);
    }
  });
});

describe('what a share says', () => {
  it('has nothing personal in it: no team or player names, only the map and the numbers', () => {
    const s = makeWorld();
    s.teams[0].name = 'Jane Q. Public';
    s.teams[1].name = 'Mr Smith’s Team';
    s.turn.winner = 0;
    const stats = [tally({ damage: 120, popped: 3, bestTurn: 80 }), tally({ damage: 40 })];
    const text = shareText(s, stats);
    expect(text).not.toMatch(/Jane|Public|Smith/);
    expect(text).toContain('120 damage');
    expect(text).toContain('tardigeddon.com');
    s.turn.winner = -1;
    expect(shareText(s, stats)).not.toMatch(/Jane|Smith/);
  });

  it('says how big the best shot was, with no names', () => {
    const stats = [tally({ bestTurn: 35 }), tally({ bestTurn: 61 }), tally()];
    expect(bestShotDamage(stats)).toBe(61);
    expect(bestShotDamage([tally(), tally()])).toBe(0);
    expect(shotText(stats)).toContain('61 damage');
    expect(shotText(stats)).toContain('tardigeddon.com');
  });
});
