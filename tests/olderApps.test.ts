import { describe, expect, it } from 'vitest';
import { OLDER_MAPS, RACE_TOO_OLD, TOO_NEW, TOO_OLD, versionProblem } from '../server/olderApps';
import { Room, type Member } from '../server/room';
import { OLDEST_PROTOCOL, PROTOCOL_VERSION, type ServerMsg, type WireFrame } from '../src/net/protocol';
import { AIM_MAX, POWER_MAX } from '../src/sim/world';
import { BTN_FIRE, type Command, type Scheme } from '../src/sim/types';

class Player implements Member {
  msgs: ServerMsg[] = [];
  constructor(public version?: number) {}
  send(msg: ServerMsg): void {
    this.msgs.push(JSON.parse(JSON.stringify(msg)) as ServerMsg);
  }
  all<T extends ServerMsg['t']>(t: T): Extract<ServerMsg, { t: T }>[] {
    return this.msgs.filter((m) => m.t === t) as Extract<ServerMsg, { t: T }>[];
  }
}

const team = (name: string) => ({ name, color: 0xe04848, hat: 'beanie', names: ['A', 'B', 'C', 'D'] });

function match(versions: (number | undefined)[], scheme: Partial<Scheme>, random: () => number = () => 0.42) {
  const room = new Room('OLDER', Date.now, random);
  const players = versions.map((v) => new Player(v));
  players.forEach((p, i) => room.join(p, team('Team ' + 'ABC'[i])));
  room.handle(players[0], { t: 'start', scheme });
  return { room, players };
}

describe('older apps online', () => {
  it('lets in the store apps’ version and the latest, and tells the rest why not', () => {
    expect(OLDEST_PROTOCOL).toBeLessThanOrEqual(PROTOCOL_VERSION);
    for (let v = OLDEST_PROTOCOL; v <= PROTOCOL_VERSION; v++) expect(versionProblem(v)).toBeNull();
    for (const v of [OLDEST_PROTOCOL - 1, 0, -1, 12.5, NaN, '13', null, undefined, {}]) expect(versionProblem(v)).toBe(TOO_OLD);
    expect(versionProblem(PROTOCOL_VERSION + 1)).toBe(TOO_NEW);
  });

  it('starts no Rope Race with an older app in the room, playing or watching, and any other game', () => {
    const { room, players } = match([13, 12], { race: true });
    expect(room.started).toBe(false);
    expect(players[0].all('error').map((e) => e.msg)).toEqual([RACE_TOO_OLD]);
    room.handle(players[0], { t: 'start', scheme: {} });
    expect(room.started).toBe(true);

    expect(match([13, 13], { race: true }).room.racing).toBe(true);
    const watched = new Room('WATCH', Date.now, () => 0.42);
    const [a, b] = [new Player(13), new Player(13)];
    watched.join(a, team('Al'));
    watched.join(b, team('Bo'));
    watched.watch(new Player(12));
    watched.handle(a, { t: 'start', scheme: { race: true } });
    expect(watched.started).toBe(false);
  });

  it('gives a room with an older app only random maps it can build', () => {
    for (let i = 0; i < 25; i++) {
      const { players } = match([13, 12], { tardisPerTeam: 1 }, () => (i + 0.5) / 25);
      expect(OLDER_MAPS).toContain(players[0].all('start')[0].scheme.mapStyle);
    }
  });

  /** The player whose turn it is drags back to `p`, moving the aim, holds it there, and lets go. */
  function drag(versions: number[], p: number, hold: number, lastAim: number) {
    const { room, players } = match(versions, { tardisPerTeam: 1, turnTime: 60, windMax: 0, mapStyle: 'mainland' });
    while (room.world!.turn.phase !== 'aim') room.step();
    const me = players[room.world!.turn.teamIdx];
    const say = (held: number, cmd?: Command) => room.handle(me, { t: 'input', f: (cmd ? [held, 0, cmd] : [held, 0]) as WireFrame });
    const facing = room.world!.tardis.find((t) => t.id === room.world!.turn.activeTardi)!.facing;
    for (let i = 0; i < hold; i++) {
      // The finger moves on every tick, as it does on a phone.
      say(BTN_FIRE, { t: 'aim', facing, aim: 100 + (i % 50), p });
      room.step();
      expect(room.world!.projectiles).toHaveLength(0);
    }
    const shown = room.world!.turn.power;
    say(BTN_FIRE, { t: 'aim', facing, aim: lastAim, p });
    say(0, { t: 'power', p: shown });
    let aim = NaN;
    let power = NaN;
    for (let i = 0; i < 6 && !room.world!.projectiles.length; i++) {
      room.step();
      aim = room.world!.turn.aim;
      power = room.world!.turn.power;
    }
    expect(room.world!.projectiles).toHaveLength(1);
    room.step();
    const frames = players[0].all('frames').flatMap((m) => m.f);
    return { aim, power, shown, frames };
  }

  it('plays a drag throw at the power and aim the finger asked for, in commands an older app knows', () => {
    const d = drag([13, 12], 500, 70, 333);
    expect(d.aim).toBe(333);
    expect(d.shown).toBeGreaterThanOrEqual(480);
    expect(d.shown).toBeLessThanOrEqual(540); // a tick or two of charge past it at most
    expect(d.frames.some((f) => f !== 0 && f[2]?.t === 'aim')).toBe(true);
    for (const f of d.frames) if (f !== 0 && f[2]?.t === 'aim') expect(f[2].p).toBeUndefined();
    // With everyone up to date it goes over the wire as the player sent it.
    expect(drag([13, 13], 500, 70, 333).frames.some((f) => f !== 0 && f[2]?.t === 'aim' && f[2].p === 500)).toBe(true);
  });

  it('holds a drag at full power until the finger lets go, and takes an aim past straight up', () => {
    const d = drag([13, 12], POWER_MAX, 200, AIM_MAX + 500);
    expect(d.shown).toBeGreaterThan(POWER_MAX * 0.95);
    expect(d.aim).toBe(AIM_MAX);
  });
});
