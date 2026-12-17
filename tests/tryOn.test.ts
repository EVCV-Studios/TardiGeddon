import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { Room, wearableTeam, type Member } from '../server/room';
import { ONLINE_TRIES, WISH_MAX, canTryOnline, cleanWishes, triedLook, wearsLook } from '../src/shop/tryOn';
import { migrateTryOn, saveWishes, triesOf, useTry, wishesOf } from '../server/tryOn';
import type { ServerMsg } from '../src/net/protocol';
import { createTerrain } from '../src/sim/terrain/terrain';
import { encodeCustomMap } from '../src/sim/terrain/custom';

/** A map with no land above the water: a match can't start on it. */
const SEA = encodeCustomMap(createTerrain(2000, 1000));

class Client implements Member {
  userId?: string;
  pid?: string;
  owned?: string[];
  triesLeft?: number;
  tryItem?: string;
  msgs: ServerMsg[] = [];
  send(msg: ServerMsg): void {
    this.msgs.push(msg);
  }
}

/** What the game server's handle() does with a team and a try, then joins the room. */
function enter(room: Room, c: Client, hat: string, raw?: unknown): void {
  const owned = c.owned ?? [];
  const tried = triedLook(raw, !!c.userId, c.triesLeft, owned);
  c.tryItem = tried;
  room.join(c, wearableTeam({ name: 'T' + room.members.length, color: 0xe04848, hat, names: ['A', 'B', '', ''] }, tried ? [...owned, tried] : owned));
}

describe('online tries: which looks', () => {
  it('are shop looks others see, not owned yet', () => {
    expect(canTryOnline('hat:wizard', [])).toBe(true);
    expect(canTryOnline('hat:wizard', ['hat:wizard'])).toBe(false);
    expect(canTryOnline('weapon:pinball', [])).toBe(false);
    expect(canTryOnline('music:nope', [])).toBe(false);
    expect(canTryOnline('hat:made-up', [])).toBe(false);
  });
  it('need a signed-in player with a try left, and a string', () => {
    expect(triedLook('hat:wizard', true, 3, [])).toBe('hat:wizard');
    expect(triedLook('hat:wizard', false, 3, [])).toBeUndefined();
    expect(triedLook('hat:wizard', true, 0, [])).toBeUndefined();
    expect(triedLook('hat:wizard', true, undefined, [])).toBeUndefined();
    expect(triedLook(['hat:wizard'], true, 3, [])).toBeUndefined();
    expect(triedLook({ toString: () => 'hat:wizard' }, true, 3, [])).toBeUndefined();
  });
  it('are worn only with the try allowed, and only that one look', () => {
    const asked = { name: 'A', hat: 'wizard', skin: 'gold' };
    expect(wearableTeam(asked, []).hat).toBe('beanie');
    expect(wearableTeam(asked, ['hat:wizard']).hat).toBe('wizard');
    // (Only the one tried look is added: a second paid look still falls back.)
    expect(wearableTeam({ ...asked, skin: 'sunshine' }, ['hat:wizard']).skin).toBe('classic');
    expect(wearsLook({ hat: 'wizard' }, 'hat:wizard')).toBe(true);
    expect(wearsLook({ hat: 'beanie' }, 'hat:wizard')).toBe(false);
    expect(wearsLook(null, 'hat:wizard')).toBe(false);
  });
});

describe('wish list rules', () => {
  it('keeps known looks only, once each, at most three', () => {
    expect(cleanWishes('nope')).toEqual([]);
    expect(cleanWishes(['hat:wizard', 'hat:wizard', 'nope', 7, 'hat:viking', 'skin:gold', 'hat:tophat'])).toHaveLength(WISH_MAX);
    expect(cleanWishes(['hat:wizard', 'hat:wizard'])).toEqual(['hat:wizard']);
  });
});

describe('online tries in a room', () => {
  const setup = () => {
    // 'hat:wizard' is a shop look; the host and a second player.
    const room = new Room('TRYME', Date.now, () => 0.42);
    const used: { id: string; item: string }[] = [];
    room.onTryUsed = async (m, item) => {
      used.push({ id: m.userId!, item });
      return m.triesLeft! - 1;
    };
    const a: Client = Object.assign(new Client(), { userId: 'ua', owned: [] as string[], triesLeft: 3 });
    const b: Client = Object.assign(new Client(), { userId: 'ub', owned: [] as string[], triesLeft: 3 });
    return { room, used, a, b };
  };
  const startedTeams = (c: Client) => (c.msgs.find((m) => m.t === 'start') as Extract<ServerMsg, { t: 'start' }> | undefined)?.teams;

  it('uses the try when the match starts, once per wearing player, and shows the look to everyone', async () => {
    const { room, used, a, b } = setup();
    enter(room, a, 'wizard', 'hat:wizard');
    enter(room, b, 'tophat');
    expect(used).toEqual([]); // not when picked
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    await new Promise(resolve => setImmediate(resolve));
    expect(used).toEqual([{ id: 'ua', item: 'hat:wizard' }]);
    expect(a.triesLeft).toBe(2);
    expect(b.triesLeft).toBe(3);
    expect(startedTeams(b)![0].hat).toBe('wizard');
  });

  it('waits for the account and strips a refused trial before play', async () => {
    const { room, a, b } = setup();
    enter(room, a, 'wizard', 'hat:wizard');
    enter(room, b, 'tophat');
    room.onTryUsed = async () => null;
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    room.step();
    expect(room.world!.tick).toBe(0);
    expect(startedTeams(b)).toBeUndefined();
    await new Promise(resolve => setImmediate(resolve));
    expect(startedTeams(b)![0].hat).toBe('beanie');
    expect(room.world!.teams[0].hat).toBe('beanie');
  });

  it('gives nothing for a look not asked as a try, or not worn, or with no tries left', () => {
    const { room, used, a, b } = setup();
    b.triesLeft = 0;
    enter(room, a, 'beanie', 'hat:wizard'); // asked a try but wears something else
    enter(room, b, 'wizard', 'hat:wizard'); // no tries left: the look falls back
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    expect(used).toEqual([]);
    expect(startedTeams(a)![1].hat).toBe('beanie');
    expect(a.triesLeft).toBe(3);
  });

  it('never counts a signed-out player, or an owned look', () => {
    const { room, used, a, b } = setup();
    a.owned = ['hat:wizard'];
    delete b.userId;
    enter(room, a, 'wizard', 'hat:wizard');
    enter(room, b, 'viking', 'hat:viking');
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    expect(used).toEqual([]);
    expect(startedTeams(a)![0].hat).toBe('wizard'); // owned
    expect(startedTeams(a)![1].hat).toBe('beanie'); // signed out: no try
  });

  it('costs nothing when the match does not start', () => {
    const { room, used, a, b } = setup();
    enter(room, a, 'wizard', 'hat:wizard');
    enter(room, b, 'tophat');
    // A custom map with no room for anyone: the match can't start.
    room.handle(a, { t: 'start', scheme: { customMap: SEA } });
    expect(room.started).toBe(false);
    expect(used).toEqual([]);
    expect(a.triesLeft).toBe(3);
    // Alone in the room (or with a CPU only) nobody else sees it either: not used.
    room.leave(b);
    room.addCpu();
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    expect(room.started).toBe(true);
    expect(used).toEqual([]);
    expect(a.triesLeft).toBe(3);
  });

  it('is for that one match: the look goes back to the default for a rematch', async () => {
    const { room, used, a, b } = setup();
    enter(room, a, 'wizard', 'hat:wizard');
    enter(room, b, 'tophat');
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    await new Promise(resolve => setImmediate(resolve));
    for (const t of room.world!.tardis) if (t.team === 1) (t.hp = 0), (t.alive = false);
    for (let i = 0; i < 50 * 60 && room.started; i++) room.step();
    expect(room.started).toBe(false);
    a.msgs = [];
    room.handle(a, { t: 'start', scheme: { tardisPerTeam: 1 } });
    expect(startedTeams(a)![0].hat).toBe('beanie');
    expect(used).toHaveLength(1);
  });
});

const DB = process.env.TEST_DATABASE_URL;

describe.skipIf(!DB)('online tries and wish list on the server (Postgres)', () => {
  let db: Pool;
  beforeAll(async () => {
    const setup = new Pool({ connectionString: DB });
    await setup.query('DROP SCHEMA IF EXISTS tryon_test CASCADE; CREATE SCHEMA tryon_test');
    await setup.end();
    db = new Pool({ connectionString: DB, options: '-c search_path=tryon_test' });
    await db.query('CREATE TABLE "user" (id text PRIMARY KEY)');
    await migrateTryOn(db);
    await db.query(`INSERT INTO "user" VALUES ('a'), ('b')`);
  });
  afterAll(async () => {
    await db.end();
  });

  it('counts tries per account, oldest first, and never gives more than the cap even at once', async () => {
    expect(await triesOf(db, 'a')).toEqual({ left: ONLINE_TRIES, used: [] });
    expect(await useTry(db, 'a', 'hat:wizard')).toBe(ONLINE_TRIES - 1);
    // Ten matches starting together on one account: only what's left is granted.
    const r = await Promise.all(Array.from({ length: 10 }, (_, i) => useTry(db, 'a', i % 2 ? 'hat:viking' : 'skin:gold')));
    expect(r.filter((x) => x !== null)).toHaveLength(ONLINE_TRIES - 1);
    expect(await useTry(db, 'a', 'hat:tophat')).toBeNull();
    const now = await triesOf(db, 'a');
    expect(now.left).toBe(0);
    expect(now.used[0]).toBe('hat:wizard');
    expect((await db.query(`SELECT count(*)::int AS n FROM online_try WHERE user_id = 'a'`)).rows[0].n).toBe(ONLINE_TRIES);
    // Another account is untouched.
    expect((await triesOf(db, 'b')).left).toBe(ONLINE_TRIES);
  });

  it('saves a cleaned wish list, and both go with the account', async () => {
    expect(await wishesOf(db, 'b')).toEqual([]);
    expect(await saveWishes(db, 'b', ['hat:wizard', 'hat:wizard', 'nope', 'hat:viking', 'skin:gold', 'hat:tophat'])).toHaveLength(WISH_MAX);
    expect(await wishesOf(db, 'b')).toHaveLength(WISH_MAX);
    expect(await saveWishes(db, 'b', [])).toEqual([]);
    expect(await wishesOf(db, 'b')).toEqual([]);
    await saveWishes(db, 'b', ['hat:wizard']);
    await useTry(db, 'b', 'hat:wizard');
    await db.query(`DELETE FROM "user" WHERE id = 'b'`);
    expect((await db.query(`SELECT 1 FROM wish_list WHERE user_id = 'b'`)).rowCount).toBe(0);
    expect((await db.query(`SELECT 1 FROM online_try WHERE user_id = 'b'`)).rowCount).toBe(0);
  });
});
