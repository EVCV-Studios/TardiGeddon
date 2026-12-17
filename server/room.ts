// One online room: a lobby of up to 10 teams, then a match that the server
// simulates and streams to every player as lockstep input frames.
// Transport-agnostic (members just have a send function), so it can be
// unit-tested without sockets.

import { createWorld, DEFAULT_NAMES, MAX_TEAMS, tick, type TeamConfig } from '../src/sim/world';
import { BTN_FIRE, CHARGE_STYLES, DEFAULT_SCHEME, EMPTY_INPUT, type InputFrame, type Scheme, type SimEvent, type WorldState } from '../src/sim/types';
import { randomBytes } from 'node:crypto';
import { WEAPONS, isWeaponId } from '../src/sim/weapons';
import { TEAM_COLORS, TEAM_NAMES } from '../src/render/palette';
import { isMapStyle } from '../src/sim/terrain/generate';
import { isCustomMap } from '../src/sim/terrain/custom';
import { defaultEmblem, isEmblem } from '../src/render/emblems';
import { ARENAS } from '../src/render/arenas';
import { seasonArenaOpen } from '../src/render/seasons';
import { tk } from '../src/i18n/tk';
import { presetTeamName, safeTeamNames } from '../src/names';
import { CpuPlayer } from '../src/ai/cpu';
import { canUse } from '../src/shop/catalog';
import { wearsLook } from '../src/shop/tryOn';
import { EMOTE_GAP, emoteById } from '../src/render/emotes';
import { MatchTally } from '../src/stats/tally';
import type { MatchResult } from './store';
import { encodeWorld, syncHash } from '../src/net/snapshot';
import { cleanFrame, toWire, type ClientMsg, type LobbySlot, type LobbyTeam, type ServerMsg, type WireFrame } from '../src/net/protocol';
import { MapDeck, mapLeftRandom } from '../src/maps/rotation';
import { isOlder, OLDER_MAPS, OlderFrames, RACE_PROTOCOL, RACE_TOO_OLD } from './olderApps';

/** The server's map deck for matches whose rules leave the map random (kept in memory). */
const SERVER_DECK = new MapDeck();
/** The same for rooms with an older app in them: only the maps it can build. */
const OLDER_DECK = new MapDeck(null, Math.random, OLDER_MAPS);

/** Frames are sent in small batches to cut message count. */
const FLUSH_EVERY = 2;
/** A hash goes out this often so clients can spot a desync. */
const HASH_EVERY = 100;
/** Most queued input frames kept for the active player. */
const QUEUE_MAX = 50;
/** Fire pressed this long (ticks) after a player's turn ran out gets a "too late" message. */
const LATE_TICKS = 150;
export const TOO_LATE = tk('Too late: your turn had run out before your shot reached the game.');

export interface Member {
  send(msg: ServerMsg): void;
  /** Their game's protocol version (server/olderApps.ts); not set means the latest. */
  version?: number;
  /**
   * A player id others can block and report: from the account when signed in
   * (stable, but never the account id itself), else made up per connection.
   */
  pid?: string;
  /** The player's account, if they're signed in. */
  userId?: string;
  /** Season weapons they've unlocked (switched on in matches they host). */
  unlocked?: string[];
  /** Everything they own (the world look they pick for a room they host must be theirs). */
  owned?: string[];
  /** Quick-play rating (signed in), for matching players of a similar level. */
  rating?: number;
  /** Their player level (src/shop/levels.ts), a small number others see by their name. */
  level?: number;
  /** The creator (⭐), Launch Winner (🏆), supporter (💛 💖), Founder (🌱) or Early bird (🐣) badge others see by their name. */
  badge?: 'founder' | 'earlybird' | 'creator' | 'winner' | 'supporter' | 'patron';
  /**
   * Their game said they allow anonymous statistics (docs/USAGE.md). Only then
   * does the server count what they do: not if they turned them off, nor if
   * their game is too old to say.
   */
  stats?: boolean;
  /** Online tries (src/shop/tryOn.ts) this signed-in player has left, from their account. */
  triesLeft?: number;
  /** The look they're trying online with the team they last sent (checked by the server, which then counted it as theirs for that team). */
  tryItem?: string;
}

export type { MatchResult };
export { cleanFrame };

/** Why a player can be reported (the game offers these; anything else is "other"). */
export const REPORT_REASONS = ['name', 'contact', 'cheating', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export interface ReportedPlayer {
  pid?: string;
  userId?: string;
  /** The names they typed, and (quick play) the made-up ones others saw. */
  typed: LobbyTeam;
  shown: LobbyTeam;
}

export interface PlayerReport {
  room: string;
  quick: boolean;
  reason: ReportReason;
  reporter: ReportedPlayer;
  reported: ReportedPlayer;
}

interface Slot {
  team: LobbyTeam;
  /** The names the player typed (quick play shows made-up ones instead): for reports. */
  typed: LobbyTeam;
  pid?: string;
  /** Who this player has reported in this room (their slot tokens), so one report each. */
  reported: Set<string>;
  /** When they last popped an emote (the room's clock), to hold them to EMOTE_GAP. */
  emoteAt: number;
  cpu: boolean;
  member: Member | null;
  /** Account of the player who took this slot (kept if they drop out). */
  userId?: string;
  unlocked?: string[];
  owned?: string[];
  /** The shop look this player is trying online (their team may wear it without owning it). */
  tried?: string;
  /** The try was used at the start of a match: the look goes back to the default after it. */
  triedUsed?: boolean;
  level?: number;
  badge?: 'founder' | 'earlybird' | 'creator' | 'winner' | 'supporter' | 'patron';
  token: string;
  queue: InputFrame[];
  held: number;
  /** Ticks of the current match this human spent disconnected (the CPU played for them). */
  absent: number;
  /** Tick their last turn ran out with no shot, or -1: a late Fire then gets told why nothing happened. */
  timedOutAt: number;
}

/** Players away for more than this share of a match earn nothing from it, even if they rejoin. */
const MAX_ABSENT_SHARE = 0.25;

const DEFAULT_TARDI_NAMES = ['Waddles', 'Tun', 'Mossy', 'Pudge'];

/** A team from untrusted data: known looks only, and names safe to show (src/names.ts). */
export function cleanTeam(t: unknown, slot: number): LobbyTeam {
  const v = (t && typeof t === 'object' ? t : {}) as Partial<LobbyTeam>;
  const { name, names } = safeTeamNames(v.name, Array.isArray(v.names) ? v.names : [], { team: 18, tardi: 14 }, { team: TEAM_NAMES[slot % TEAM_NAMES.length], tardi: DEFAULT_TARDI_NAMES });
  return {
    name,
    color: typeof v.color === 'number' && TEAM_COLORS.includes(v.color) ? v.color : TEAM_COLORS[slot % TEAM_COLORS.length],
    hat: typeof v.hat === 'string' && /^[a-z]{1,16}$/.test(v.hat) ? v.hat : 'beanie',
    skin: typeof v.skin === 'string' && /^[a-z]{1,16}$/.test(v.skin) ? v.skin : 'classic',
    aim: typeof v.aim === 'string' && /^[a-z]{1,16}$/.test(v.aim) ? v.aim : 'classic',
    fx: typeof v.fx === 'string' && /^[a-z]{1,16}$/.test(v.fx) ? v.fx : 'classic',
    dance: typeof v.dance === 'string' && /^[a-z]{1,16}$/.test(v.dance) ? v.dance : 'classic',
    grave: typeof v.grave === 'string' && /^[a-z]{1,16}$/.test(v.grave) ? v.grave : 'classic',
    emblem: isEmblem(v.emblem) ? v.emblem : defaultEmblem(slot),
    face: typeof v.face === 'string' && /^[a-z]{1,16}$/.test(v.face) ? v.face : 'classic',
    oops: typeof v.oops === 'string' && /^[a-z]{1,16}$/.test(v.oops) ? v.oops : 'classic',
    party: typeof v.party === 'string' && /^[a-z]{1,16}$/.test(v.party) ? v.party : 'classic',
    pop: typeof v.pop === 'string' && /^[a-z]{1,16}$/.test(v.pop) ? v.pop : 'classic',
    chute: typeof v.chute === 'string' && /^[a-z]{1,16}$/.test(v.chute) ? v.chute : 'classic',
    rope: typeof v.rope === 'string' && /^[a-z]{1,16}$/.test(v.rope) ? v.rope : 'classic',
    trail: typeof v.trail === 'string' && /^[a-z]{1,16}$/.test(v.trail) ? v.trail : 'classic',
    tag: typeof v.tag === 'string' && /^[a-z]{1,16}$/.test(v.tag) ? v.tag : 'classic',
    splash: typeof v.splash === 'string' && /^[a-z]{1,16}$/.test(v.splash) ? v.splash : 'classic',
    names,
    charge: CHARGE_STYLES.find((c) => c === v.charge) ?? 'normal',
  };
}

/**
 * The team as sent, but with a shop hat its player doesn't own swapped for
 * the default one. Leaves anything else for cleanTeam to tidy.
 */
export function wearableTeam<T>(t: T, owned: readonly string[]): T {
  if (!t || typeof t !== 'object') return t;
  const { hat, skin, aim, fx, dance, grave, face, oops, party, pop, chute, rope, trail, tag, splash } = t as { hat?: unknown; skin?: unknown; aim?: unknown; fx?: unknown; dance?: unknown; grave?: unknown; face?: unknown; oops?: unknown; party?: unknown; pop?: unknown; chute?: unknown; rope?: unknown; trail?: unknown; tag?: unknown; splash?: unknown };
  let out = t;
  if (typeof hat === 'string' && !canUse('hat', hat, owned)) out = { ...out, hat: 'beanie' };
  if (typeof skin === 'string' && !canUse('skin', skin, owned)) out = { ...out, skin: 'classic' };
  if (typeof aim === 'string' && !canUse('aim', aim, owned)) out = { ...out, aim: 'classic' };
  if (typeof fx === 'string' && !canUse('fx', fx, owned)) out = { ...out, fx: 'classic' };
  if (typeof dance === 'string' && !canUse('dance', dance, owned)) out = { ...out, dance: 'classic' };
  if (typeof grave === 'string' && !canUse('grave', grave, owned)) out = { ...out, grave: 'classic' };
  if (typeof face === 'string' && !canUse('face', face, owned)) out = { ...out, face: 'classic' };
  if (typeof oops === 'string' && !canUse('oops', oops, owned)) out = { ...out, oops: 'classic' };
  if (typeof party === 'string' && !canUse('party', party, owned)) out = { ...out, party: 'classic' };
  if (typeof pop === 'string' && !canUse('pop', pop, owned)) out = { ...out, pop: 'classic' };
  if (typeof chute === 'string' && !canUse('chute', chute, owned)) out = { ...out, chute: 'classic' };
  if (typeof rope === 'string' && !canUse('rope', rope, owned)) out = { ...out, rope: 'classic' };
  if (typeof trail === 'string' && !canUse('trail', trail, owned)) out = { ...out, trail: 'classic' };
  if (typeof tag === 'string' && !canUse('tag', tag, owned)) out = { ...out, tag: 'classic' };
  if (typeof splash === 'string' && !canUse('splash', splash, owned)) out = { ...out, splash: 'classic' };
  return out;
}

/** Only known scheme fields, clamped to sane ranges. */
export function cleanScheme(raw: unknown): Partial<Scheme> {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Partial<Scheme> = {};
  const num = (k: keyof Scheme, lo: number, hi: number) => {
    const x = v[k];
    if (typeof x === 'number' && Number.isFinite(x)) (out as Record<string, number>)[k] = Math.max(lo, Math.min(hi, x));
  };
  num('turnTime', 10, 120);
  num('retreatTime', 0, 10);
  num('startHp', 10, 300);
  num('tardisPerTeam', 1, 4);
  num('windMax', 0, 1);
  num('mines', 0, 30);
  num('mineFuse', 1, 5);
  num('drums', 0, 20);
  num('crateChance', 0, 1);
  num('roundTime', 1, 60);
  num('waterRise', 0, 100);
  num('supers', 0, 5);
  num('armour', 0, 100);
  num('aimGuide', 0, 2);
  for (const k of ['turnTime', 'retreatTime', 'startHp', 'tardisPerTeam', 'mines', 'mineFuse', 'drums', 'roundTime', 'waterRise', 'supers', 'armour', 'aimGuide'] as const) {
    if (out[k] !== undefined) out[k] = Math.round(out[k]);
  }
  if (typeof v.fallDamage === 'boolean') out.fallDamage = v.fallDamage;
  if (typeof v.friendlyFire === 'boolean') out.friendlyFire = v.friendlyFire;
  if (typeof v.movement === 'boolean') out.movement = v.movement;
  if (typeof v.race === 'boolean') out.race = v.race;
  if (typeof v.weather === 'boolean') out.weather = v.weather;
  if (isMapStyle(v.mapStyle)) out.mapStyle = v.mapStyle;
  // A map from the host's map editor: checked to be a sane map before anyone builds it.
  if (isCustomMap(v.customMap)) out.customMap = v.customMap;
  if (typeof v.arena === 'string' && ARENAS.some((a) => a.id === v.arena) && seasonArenaOpen(v.arena)) out.arena = v.arena;
  num('raceRounds', 1, 10);
  if (out.raceRounds !== undefined) out.raceRounds = Math.round(out.raceRounds);
  if (v.weapons && typeof v.weapons === 'object') {
    const w: Record<string, number> = {};
    for (const [id, n] of Object.entries(v.weapons as Record<string, unknown>)) {
      if (isWeaponId(id) && !WEAPONS[id].hidden && typeof n === 'number' && Number.isInteger(n) && n >= -1 && n <= 99) w[id] = n;
    }
    out.weapons = w;
  }
  return out;
}

/** A rejoin token: secret, so nobody can take over a dropped player's slot. */
function randomToken(): string {
  return randomBytes(16).toString('base64url');
}

/** Most people watching one room. */
export const MAX_WATCHERS = 8;

export class Room {
  private slots: Slot[] = [];
  /** Spectators: they get everything the players get, but have no slot and no say. */
  private watchers = new Set<Member>();
  private host = 0;
  private state: WorldState | null = null;
  private teams: TeamConfig[] = [];
  private scheme: Partial<Scheme> = {};
  private cpus = new Map<number, CpuPlayer>();
  private tally: MatchTally | null = null;
  private outbox: WireFrame[] = [];
  private outFrom = 0;
  private lastTeam = -1;
  /** Puts frames in words an older app knows, while one is in the room (server/olderApps.ts). */
  private older = new OlderFrames();
  /** Tick (ms clock) when the last connected human left; used to close empty rooms. */
  emptySince = 0;
  /** Called when a match finishes, with the signed-in players' results (for account stats). */
  onResult: ((results: MatchResult[]) => void) | null = null;
  /** Called when a player reports another one. */
  onReport: ((r: PlayerReport) => void) | null = null;
  /** Quick play with strangers: every team gets a made-up name instead of what its player typed. */
  quick = false;
  /** Told when someone new joins, and when a match (or a rematch) starts: for the anonymous play statistics. */
  onUsage: ((what: 'joined' | 'started' | 'rematch', who: Member[]) => void) | null = null;
  /** Reserve a trial before releasing the match to clients. */
  onTryUsed: ((member: Member, item: string) => Promise<number | null>) | null = null;
  private reserving = false;
  /** Matches started in this room. */
  private played = 0;

  constructor(
    readonly code: string,
    private now: () => number = Date.now,
    private random: () => number = Math.random,
  ) {}

  get started(): boolean {
    return this.state !== null;
  }

  /** A friend could still come in: a private room's lobby with a slot free. */
  get joinable(): boolean {
    return !this.state && !this.quick && this.slots.length < MAX_TEAMS;
  }

  get world(): WorldState | null {
    return this.state;
  }

  /** Everyone connected to this room, watchers included. */
  get members(): Member[] {
    return [...this.slots.flatMap((s) => (s.member ? [s.member] : [])), ...this.watchers];
  }

  /** Someone here has an older app, so the match keeps to what it can play. */
  private get hasOlder(): boolean {
    return this.members.some((m) => isOlder(m.version));
  }

  /** A Rope Race is on: only games with its finish line can follow it. */
  get racing(): boolean {
    return !!this.state?.race;
  }

  /**
   * Watch the room (spectate): see the lobby and the match, with no team and
   * no say. Returns false if it already has as many watchers as it takes.
   */
  watch(member: Member): boolean {
    if (this.watchers.size >= MAX_WATCHERS) return false;
    this.watchers.add(member);
    member.send({ t: 'room', code: this.code, slots: this.lobbySlots(), you: -1, token: '', started: this.started });
    if (this.state && !this.reserving) {
      this.flush();
      member.send({ t: 'snapshot', state: encodeWorld(this.state), teams: this.teams, you: -1 });
    }
    return true;
  }

  get humansConnected(): number {
    return this.slots.filter((s) => s.member).length;
  }

  /** Add a new human (or reclaim a slot with its token). Returns false if the room is full. */
  join(member: Member, team: unknown, token?: string): boolean {
    // The token is secret, so it's the same player: they may take the slot back
    // even while their old connection still looks open (it went quiet, and
    // their game gave up on it before our heartbeat did).
    const back = token ? this.slots.find((s) => s.token === token && !s.cpu) : undefined;
    if (back) {
      back.member = member;
      this.emptySince = 0;
      if (!this.slots[this.host]?.member) this.host = this.slots.indexOf(back);
      this.broadcastRoom();
      if (this.state && !this.reserving) this.sendSnapshot(back);
      return true;
    }
    if (this.state || this.slots.length >= MAX_TEAMS) return false;
    const slot = this.newSlot(cleanTeam(team, this.slots.length), false);
    slot.member = member;
    slot.pid = member.pid;
    slot.userId = member.userId;
    slot.unlocked = member.unlocked;
    slot.owned = member.owned;
    slot.tried = member.userId && (member.triesLeft ?? 0) > 0 ? member.tryItem : undefined;
    slot.badge = member.badge;
    slot.level = member.level;
    if (this.slots.length === 1 || !this.slots[this.host]?.member) this.host = this.slots.length - 1;
    this.emptySince = 0;
    // (Whoever made a private room is in it first: they made it, they didn't join it.)
    if (!this.quick && this.slots.length > 1) this.onUsage?.('joined', [member]);
    this.broadcastRoom();
    return true;
  }

  leave(member: Member): void {
    if (this.watchers.delete(member)) return;
    const slot = this.slots.find((s) => s.member === member);
    if (!slot) return;
    slot.member = null;
    slot.queue = [];
    slot.held = 0;
    if (!this.state) {
      // In the lobby a leaver's slot goes away.
      this.slots.splice(this.slots.indexOf(slot), 1);
    }
    this.pickHost();
    if (this.humansConnected === 0) this.emptySince = this.now();
    this.broadcastRoom();
  }

  handle(member: Member, msg: ClientMsg): void {
    if (this.reserving) return;
    const idx = this.slots.findIndex((s) => s.member === member);
    if (idx < 0) return;
    const slot = this.slots[idx];
    const isHost = idx === this.host;
    switch (msg.t) {
      case 'addCpu':
        if (isHost) this.addCpu();
        break;
      case 'removeSlot':
        if (isHost && !this.state && this.slots[msg.idx]?.cpu) {
          this.slots.splice(msg.idx, 1);
          this.pickHost();
          this.broadcastRoom();
        }
        break;
      case 'start':
        // The host's unlocked season weapons are switched on for everyone in the room.
        if (isHost && !this.state && this.slots.length >= 2) this.startMatch(msg.scheme, slot.unlocked ?? [], slot.owned ?? []);
        break;
      case 'input': {
        if (!this.state) break;
        const f = cleanFrame(msg.f);
        if (slot.timedOutAt >= 0 && (f.held & BTN_FIRE) !== 0) this.tooLate(slot);
        else if (this.state.turn.teamIdx === idx && slot.queue.length < QUEUE_MAX) slot.queue.push(f);
        break;
      }
      case 'resync':
        if (this.state) this.sendSnapshot(slot);
        break;
      case 'leave':
        this.leave(member);
        break;
      case 'emote': {
        // Only during a match, only a known emote the player owns, and not too often.
        if (!this.state || typeof msg.id !== 'string' || !emoteById(msg.id) || !canUse('emote', msg.id, slot.owned ?? [])) break;
        const now = this.now();
        if (now - slot.emoteAt < EMOTE_GAP * 1000 - 250) break;
        slot.emoteAt = now;
        this.broadcast({ t: 'emote', team: idx, id: msg.id });
        break;
      }
      case 'report': {
        const target = this.slots[msg.idx];
        if (!target || target === slot || target.cpu || slot.reported.has(target.token)) break;
        slot.reported.add(target.token);
        const who = (x: Slot): ReportedPlayer => ({ pid: x.pid, userId: x.userId, typed: x.typed, shown: x.team });
        const reason = (REPORT_REASONS as readonly string[]).includes(msg.reason) ? (msg.reason as ReportReason) : 'other';
        this.onReport?.({ room: this.code, quick: this.quick, reason, reporter: who(slot), reported: who(target) });
        break;
      }
    }
  }

  /** Add a CPU team (lobby only). */
  addCpu(): void {
    if (this.state || this.slots.length >= MAX_TEAMS) return;
    this.newSlot(cleanTeam({}, this.slots.length), true);
    this.broadcastRoom();
  }

  /** Start the match now (used by quick play, which has no host: standard weapons only). */
  start(scheme: unknown): void {
    if (!this.state && this.slots.length >= 2) this.startMatch(scheme, [], []);
  }

  /** Advance the match by one tick (call at 50 Hz). */
  step(): void {
    if (this.reserving) return;
    const s = this.state;
    if (!s) return;
    for (const sl of this.slots) if (!sl.cpu && !sl.member) sl.absent++;
    const ti = s.turn.teamIdx;
    if (ti !== this.lastTeam) {
      // New turn: forget anything queued during the previous one.
      for (const sl of this.slots) {
        sl.queue = [];
        sl.held = 0;
      }
      if (this.slots[ti]) this.slots[ti].timedOutAt = -1;
      this.lastTeam = ti;
    }
    const slot = this.slots[ti];
    let frame: InputFrame = EMPTY_INPUT;
    if (slot && (slot.cpu || !slot.member)) {
      // CPU teams, and players who dropped out, are played by the computer.
      let cpu = this.cpus.get(ti);
      if (!cpu) this.cpus.set(ti, (cpu = new CpuPlayer('normal')));
      frame = cpu.next(s);
    } else if (slot) {
      const q = slot.queue.shift();
      if (q) slot.held = q.held;
      frame = q ?? { held: slot.held, pressed: 0 };
      if (this.hasOlder) {
        const o = this.older.next(frame, s);
        if (o.again) {
          slot.queue.unshift(frame);
          slot.held = o.frame.held;
        }
        frame = o.frame;
      }
    }
    const was = { phase: s.turn.phase, timer: s.turn.timer };
    const events: SimEvent[] = [];
    tick(s, frame, events);
    if (slot && !slot.cpu) {
      if (was.phase === 'aim' && was.timer <= 1 && s.turn.phase !== 'aim' && s.turn.phase !== 'retreat') {
        // The clock ran out before they fired. A Fire still on its way (or
        // waiting in the queue) will do nothing, so they get told why.
        slot.timedOutAt = s.tick;
        if (slot.queue.some((q) => (q.held & BTN_FIRE) !== 0)) this.tooLate(slot);
      }
    }
    for (const sl of this.slots) if (sl.timedOutAt >= 0 && s.tick - sl.timedOutAt > LATE_TICKS) sl.timedOutAt = -1;
    this.tally?.add(s, events);
    this.outbox.push(toWire(frame));
    if (this.outbox.length >= FLUSH_EVERY) this.flush();
    if (s.tick % HASH_EVERY === 0) {
      this.flush();
      this.broadcast({ t: 'hash', tick: s.tick, h: syncHash(s) });
    }
    if (s.turn.phase === 'gameover') {
      this.flush();
      // Signed-in players here at the end who played most of the match, each account
      // once (two tabs don't pay twice; leaving, or rejoining just for the end, pays nothing).
      const seen = new Set<string>();
      const paid = this.slots.flatMap((sl, i) => {
        if (!sl.userId || sl.cpu || !sl.member || sl.absent > s.tick * MAX_ABSENT_SHARE || seen.has(sl.userId)) return [];
        seen.add(sl.userId);
        return [{ i, userId: sl.userId }];
      });
      // The online Slime rate needs two or more different accounts playing each
      // other; against the CPU or guests it pays the CPU rate, under its daily cap.
      const slime = paid.length >= 2 ? ('online' as const) : ('cpu' as const);
      // Quick play between two or more accounts is ranked (private rooms never are).
      const ranked = this.quick && paid.length >= 2;
      const results: MatchResult[] = paid.map(({ i, userId }) => ({ userId, mode: 'online' as const, slime, won: s.turn.winner === i, ...this.tally!.teams[i], ...(ranked ? { ranked } : {}) }));
      if (results.length) this.onResult?.(results);
      // A look tried online was for that one match: back to the default for any rematch.
      for (const sl of this.slots) {
        if (!sl.triedUsed) continue;
        sl.team = wearableTeam(sl.team, sl.owned ?? []);
        sl.tried = undefined;
        sl.triedUsed = false;
      }
      // Back to the lobby for a rematch; disconnected players' slots are freed.
      this.state = null;
      this.slots = this.slots.filter((sl) => sl.cpu || sl.member);
      this.pickHost();
      this.broadcastRoom();
    }
  }

  private newSlot(team: LobbyTeam, cpu: boolean): Slot {
    const typed: LobbyTeam = { ...team, names: [...team.names] };
    if (this.quick) {
      // Strangers never see each other's typed names: made-up ones, kept unique in the room.
      let name = presetTeamName(this.random);
      for (let i = 0; i < 20 && this.slots.some((s) => s.team.name === name); i++) name = presetTeamName(this.random);
      team.name = name;
      team.names = DEFAULT_NAMES.slice(this.slots.length * 4, this.slots.length * 4 + 4);
    }
    // Keep colours, team names and tardi names unique within the room.
    if (this.slots.some((s) => s.team.color === team.color)) {
      team.color = TEAM_COLORS.find((c) => !this.slots.some((s) => s.team.color === c)) ?? team.color;
    }
    if (this.slots.some((s) => s.team.name === team.name)) {
      const free = TEAM_NAMES.find((n) => !this.slots.some((s) => s.team.name === n));
      team.name = free ?? `${team.name.slice(0, 15)} ${this.slots.length + 1}`;
    }
    const used = new Set(this.slots.flatMap((s) => s.team.names));
    team.names = team.names.map((n) => {
      if (!used.has(n)) {
        used.add(n);
        return n;
      }
      const alt = DEFAULT_NAMES.find((d) => !used.has(d)) ?? n;
      used.add(alt);
      return alt;
    });
    const slot: Slot = { team, typed, reported: new Set(), emoteAt: -Infinity, cpu, member: null, token: randomToken(), queue: [], held: 0, absent: 0, timedOutAt: -1 };
    this.slots.push(slot);
    return slot;
  }

  private pickHost(): void {
    if (this.slots[this.host]?.member) return;
    const h = this.slots.findIndex((s) => s.member);
    this.host = h < 0 ? 0 : h;
  }

  private startMatch(rawScheme: unknown, unlocked: string[], owned: string[]): void {
    this.scheme = { ...cleanScheme(rawScheme), unlocked: unlocked.filter((id) => isWeaponId(id) && WEAPONS[id].locked) };
    // Older apps don't know the finish line: they'd race to the flag while everyone else had finished.
    if (this.scheme.race && this.members.some((m) => m.version !== undefined && m.version < RACE_PROTOCOL)) {
      this.slots[this.host]?.member?.send({ t: 'error', msg: RACE_TOO_OLD });
      return;
    }
    // The host picks the world everyone sees: a free one, or one they own.
    if (this.scheme.arena && !canUse('arena', this.scheme.arena, owned)) delete this.scheme.arena;
    this.teams = this.slots.map((s) => ({ name: s.team.name, color: s.team.color, hat: s.team.hat, skin: s.team.skin, aim: s.team.aim, fx: s.team.fx, dance: s.team.dance, grave: s.team.grave, emblem: s.team.emblem, face: s.team.face, oops: s.team.oops, party: s.team.party, pop: s.team.pop, chute: s.team.chute, rope: s.team.rope, trail: s.team.trail, tag: s.team.tag, splash: s.team.splash, names: s.team.names, cpu: s.cpu, charge: s.cpu ? 'normal' : s.team.charge }));
    const seed = (this.random() * 1e9) | 0;
    try {
      // Map left random: the server's deck picks it (the map of the week now and then),
      // and the rules every player gets name it.
      if (mapLeftRandom({ ...DEFAULT_SCHEME, ...this.scheme })) this.scheme.mapStyle = (this.hasOlder ? OLDER_DECK : SERVER_DECK).next();
      this.state = createWorld({ seed, teams: this.teams, scheme: { ...DEFAULT_SCHEME, ...this.scheme } });
    } catch (e) {
      // A custom map without room for everyone: tell the host, stay in the lobby.
      // (The sim's English text, marked here so the game can show it translated.)
      tk('That map hasn’t room for everyone: draw more land above the water.');
      this.slots[this.host]?.member?.send({ t: 'error', msg: e instanceof Error ? e.message : tk('That match couldn’t start.') });
      this.state = null;
      return;
    }
    this.cpus.clear();
    const trials = this.slots.filter(sl => sl.member && sl.tried && wearsLook(sl.team, sl.tried));
    if (trials.length && this.humansConnected >= 2) {
      this.reserving = true;
      void Promise.all(trials.map(sl => this.reserveTrial(sl))).then(() => {
        this.reserving = false;
        this.beginPlay(seed);
      });
    } else {
      this.beginPlay(seed);
    }
  }

  private beginPlay(seed: number): void {
    // (The players, not anyone watching.)
    this.onUsage?.(this.played++ ? 'rematch' : 'started', this.slots.flatMap((s) => (s.member ? [s.member] : [])));
    this.tally = new MatchTally(this.teams.length);
    for (const sl of this.slots) {
      sl.absent = 0;
      sl.timedOutAt = -1;
    }
    this.outbox = [];
    this.outFrom = 0;
    this.lastTeam = -1;
    this.older.reset();
    this.broadcastRoom();
    this.slots.forEach((s, i) => s.member?.send({ t: 'start', seed, scheme: this.scheme, teams: this.teams, you: i }));
    for (const w of this.watchers) w.send({ t: 'start', seed, scheme: this.scheme, teams: this.teams, you: -1 });
  }

  private async reserveTrial(sl: Slot): Promise<void> {
    const who = sl.member!;
    const item = sl.tried!;
    let left: number | null = null;
    try {
      left = await this.onTryUsed?.(who, item) ?? null;
    } catch (error) {
      console.error('Trial unavailable', error);
    }
    who.triesLeft = left ?? 0;
    if (left !== null) {
      sl.triedUsed = true;
      return;
    }
    // The world is already validated. Update the lobby, start packet and snapshots together.
    const i = this.slots.indexOf(sl);
    const owned = sl.owned ?? [];
    sl.tried = undefined;
    sl.team = wearableTeam(sl.team, owned);
    this.teams[i] = wearableTeam(this.teams[i], owned);
    this.state!.teams[i] = wearableTeam(this.state!.teams[i], owned);
  }

  /** Tell a player their Fire came after their turn had run out (once per turn). */
  private tooLate(slot: Slot): void {
    slot.timedOutAt = -1;
    slot.member?.send({ t: 'error', msg: TOO_LATE });
  }

  private flush(): void {
    if (this.outbox.length === 0) return;
    this.broadcast({ t: 'frames', from: this.outFrom, f: this.outbox });
    this.outFrom += this.outbox.length;
    this.outbox = [];
  }

  private sendSnapshot(slot: Slot): void {
    if (!this.state || !slot.member) return;
    this.flush();
    slot.member.send({ t: 'snapshot', state: encodeWorld(this.state), teams: this.teams, you: this.slots.indexOf(slot) });
  }

  private lobbySlots(): LobbySlot[] {
    return this.slots.map((s, i) => ({ team: s.team, cpu: s.cpu, host: i === this.host, connected: s.cpu || s.member !== null, ...(s.pid ? { pid: s.pid } : {}), ...(s.badge ? { badge: s.badge } : {}), ...(s.level && s.level > 1 ? { level: s.level } : {}) }));
  }

  private broadcastRoom(): void {
    const slots = this.lobbySlots();
    this.slots.forEach((s, i) => s.member?.send({ t: 'room', code: this.code, slots, you: i, token: s.token, started: this.started }));
    for (const w of this.watchers) w.send({ t: 'room', code: this.code, slots, you: -1, token: '', started: this.started });
  }

  private broadcast(msg: ServerMsg): void {
    for (const s of this.slots) s.member?.send(msg);
    for (const w of this.watchers) w.send(msg);
  }
}
