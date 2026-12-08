// Medal frames and emotes: shop looks. Looks only; emotes go through the server,
// which lets through only known emotes the player owns, and not too often.
import { describe, expect, it } from 'vitest';
import { SPLASHES } from '../src/render/finales';
import { EMOTES, EMOTE_GAP } from '../src/render/emotes';
import { SHOP_ITEMS, canUse } from '../src/shop/catalog';
import { cleanTeam, Room, wearableTeam, type Member } from '../server/room';
import { createWorld, hashWorld, tick } from '../src/sim/world';
import { EMPTY_INPUT } from '../src/sim/types';
import type { ServerMsg } from '../src/net/protocol';
import { emoteArt, splashArt } from '../src/ui/cosmeticArt';

class Client implements Member {
  owned?: string[];
  msgs: ServerMsg[] = [];
  send(msg: ServerMsg): void {
    this.msgs.push(JSON.parse(JSON.stringify(msg)) as ServerMsg);
  }
  emotes() {
    return this.msgs.filter((m): m is Extract<ServerMsg, { t: 'emote' }> => m.t === 'emote');
  }
}

const team = (name: string) => ({ name, color: 0xe04848, hat: 'tophat', names: ['A', 'B', '', ''] });

describe('medal frames', () => {
  it('are free, earned with Slime, or sold for coins', () => {
    const items = SHOP_ITEMS.filter((i) => i.kind === 'splash');
    expect(items.length).toBe(SPLASHES.length - 1);
    expect(canUse('splash', 'classic', [])).toBe(true);
    expect(items.some((i) => i.slime)).toBe(true);
    expect(items.filter((i) => i.coins).length).toBeGreaterThan(items.filter((i) => i.slime).length);
    for (const s of SPLASHES) expect(items.some((i) => i.ref === s.id) || s.id === 'classic', s.id).toBe(true);
  });

  it('online, a frame the player hasn’t unlocked is swapped for the plain one', () => {
    expect(wearableTeam({ name: 'A', splash: 'neon' }, [])).toMatchObject({ splash: 'classic' });
    expect(wearableTeam({ name: 'A', splash: 'neon' }, ['splash:neon'])).toMatchObject({ splash: 'neon' });
    expect(cleanTeam({ splash: '<b>' }, 0)).toMatchObject({ splash: 'classic' });
  });

  it('change nothing in how a match plays', () => {
    const teams = (splash?: string) => [
      { name: 'A', color: 0xe04848, cpu: false, splash },
      { name: 'B', color: 0x3a7be0, cpu: false },
    ];
    const a = createWorld({ seed: 13, teams: teams('comic') });
    const b = createWorld({ seed: 13, teams: teams() });
    for (let i = 0; i < 200; i++) {
      tick(a, EMPTY_INPUT, []);
      tick(b, EMPTY_INPUT, []);
    }
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(a.teams[0].splash).toBe('comic');
    expect(b.teams[0].splash).toBe('classic');
  });

  it('each has its own picture', () => {
    expect(new Set(SPLASHES.map((s) => splashArt(s.id, 0x3a7be0))).size).toBe(SPLASHES.length);
  });
});

describe('emotes', () => {
  it('two are free; the rest are earned with Slime or sold for coins', () => {
    const items = SHOP_ITEMS.filter((i) => i.kind === 'emote');
    expect(EMOTES.filter((e) => canUse('emote', e.id, [])).map((e) => e.id)).toEqual(['thumbs', 'laugh']);
    expect(items.length).toBe(EMOTES.length - 2);
    expect(items.some((i) => i.slime)).toBe(true);
    for (const i of items) expect(EMOTES.some((e) => e.id === i.ref), i.ref).toBe(true);
    expect(new Set(EMOTES.map((e) => emoteArt(e.id))).size).toBe(EMOTES.length);
  });

  it('online, the server passes on only known emotes the player owns, and not too often', () => {
    let now = 1_000_000;
    const room = new Room('EMOTE', () => now, () => 0.42);
    const a = new Client();
    a.owned = ['emote:crown'];
    const b = new Client();
    room.join(a, team('Alpha'));
    room.join(b, team('Bravo'));
    // Not before the match starts.
    room.handle(a, { t: 'emote', id: 'thumbs' });
    expect(b.emotes()).toEqual([]);
    room.handle(a, { t: 'start', scheme: {} });
    room.handle(a, { t: 'emote', id: 'thumbs' });
    expect(b.emotes()).toEqual([{ t: 'emote', team: 0, id: 'thumbs' }]);
    expect(a.emotes()).toHaveLength(1); // the sender sees it too
    // Too soon after the last one.
    now += 1000;
    room.handle(a, { t: 'emote', id: 'laugh' });
    expect(b.emotes()).toHaveLength(1);
    now += EMOTE_GAP * 1000;
    room.handle(a, { t: 'emote', id: 'crown' }); // owned
    now += EMOTE_GAP * 1000;
    room.handle(b, { t: 'emote', id: 'crown' }); // not owned by Bravo
    now += EMOTE_GAP * 1000;
    room.handle(b, { t: 'emote', id: 'free text!' }); // not an emote
    now += EMOTE_GAP * 1000;
    room.handle(b, { t: 'emote', id: 'gg' } ); // not owned by Bravo either
    room.handle(b, { t: 'emote', id: 'laugh' });
    expect(a.emotes().map((m) => [m.team, m.id])).toEqual([[0, 'thumbs'], [0, 'crown'], [1, 'laugh']]);
  });
});
