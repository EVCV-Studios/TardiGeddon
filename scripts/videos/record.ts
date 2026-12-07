// The match recorder: plays a FULL match of every kind of setup (each game
// style × map style × number of teams), as "human against human" and "human
// against CPU", and keeps every one as raw footage: the replay (the starting
// world and every button press), what happened tick by tick, and the best
// moments. docs/social/VIDEOS.md §3.9.
//
//   npm run videos:record                      (everything: 900 matches)
//   npm run videos:record -- --modes hvh --styles chaos,pro --maps sky --teams 2-4
//   npm run videos:record -- --rounds 2        (a second, different match of each)
//
// The "humans" are the computer driven to play like people (human.ts); each
// match says so (setup.simulated). Run it again after an interruption: setups
// already recorded are skipped. The output folders are the scout's shape, so
// render.mjs films from them: --scout store/videos/raw.

import { execFileSync, fork } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createWorld, hashWorld, tick } from '../../src/sim/world';
import { CpuPlayer } from '../../src/ai/cpu';
import { MAP_STYLES } from '../../src/sim/terrain/generate';
import { presetScheme, SCHEME_PRESETS } from '../../src/sim/schemes';
import { decodeWorld, encodeWorld } from '../../src/net/snapshot';
import { cleanFrame } from '../../src/net/protocol';
import { MAX_FRAMES, packFrames, unpackFrames } from '../../src/challenge/daily';
import { presetTeamName } from '../../src/names';
import { HATS } from '../../src/render/hats';
import { SKINS } from '../../src/render/skins';
import { TEAM_COLORS } from '../../src/render/palette';
import type { CpuSkill } from '../../src/ai/skills';
import type { InputFrame, SimEvent, WorldState } from '../../src/sim/types';
import { HumanPlayer, type Persona } from './human';
import { momentTracker, type ScoutedMatch } from './scout';

export type Mode = 'hvh' | 'hvcpu';
export const MODE_NAMES: Record<Mode, string> = { hvh: 'Human vs human', hvcpu: 'Human vs CPU' };

export interface Setup {
  /** "hvh-chaos-sky-4-r1": one of each is recorded. */
  id: string;
  mode: Mode;
  style: string;
  map: string;
  teams: number;
  round: number;
}

export interface RecordedMatch extends ScoutedMatch {
  setup: Setup & {
    /** The "human" players are computer-driven: never present these as real people's games. */
    simulated: true;
    players: { team: string; control: 'human' | 'cpu'; skill: CpuSkill; pace?: number; fidget?: number }[];
    tardisPerTeam: number;
    roundTime: number;
    turns: number;
    winnerControl: 'human' | 'cpu' | null;
    /** The replay was played again from the start and ended in the same world. */
    verified: boolean;
    /** The code that played it: replays only play out the same on the same game. */
    commit: string;
  };
}

/** Rope Race runs on its own courses, so the map style doesn't apply. */
export function allSetups(modes: Mode[], styles: string[], maps: string[], teams: number[], rounds: number): Setup[] {
  const out: Setup[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (const mode of modes) {
      for (const style of styles) {
        for (const map of style === 'roperace' ? ['course'] : maps) {
          for (const n of teams) out.push({ id: `${mode}-${style}-${map}-${n}-r${round}`, mode, style, map, teams: n, round });
        }
      }
    }
  }
  return out;
}

/** A small seeded random, so a setup plays out the same every run. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from the setup's name (FNV-1a), clear of the scout's seeds; also the match's file name. */
export function setupSeed(id: string, attempt: number): number {
  let h = 0x811c9dc5;
  for (const c of `${id}#${attempt}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 1_000_000 + ((h >>> 0) % 2_000_000_000);
}

export interface Played {
  match: RecordedMatch;
  /** [tick, event] for everything that happened, bar the terrain redraws and bounces. */
  events: [number, SimEvent][];
}

/** One attempt at a setup. Later attempts make for shorter matches, to finish inside the replay limit. */
export function playSetup(setup: Setup, attempt = 0, commit = ''): Played {
  const seed = setupSeed(setup.id, attempt);
  const r = rng(seed);
  Math.random = rng(seed ^ 0x9e3779b9);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
  const base = presetScheme(setup.style);
  let tardisPerTeam = setup.teams >= 7 ? Math.min(2, base.tardisPerTeam) : setup.teams >= 4 ? Math.min(3, base.tardisPerTeam) : base.tardisPerTeam;
  if (attempt >= 2) tardisPerTeam = Math.max(1, tardisPerTeam - 1);
  const roundTime = attempt >= 1 ? Math.min(base.roundTime, 8 - Math.min(3, attempt - 1) * 2) : base.roundTime;
  const names = new Set<string>();
  while (names.size < setup.teams) names.add(presetTeamName(r));
  const skill = (): CpuSkill => {
    const x = r();
    return x < 0.18 ? 'easy' : x < 0.65 ? 'normal' : 'hard';
  };
  // Human against CPU: one person, the rest are the game's own computer players.
  const players = [...names].map((team, i) => {
    const control: 'human' | 'cpu' = setup.mode === 'hvh' || i === 0 ? 'human' : 'cpu';
    const s = skill();
    if (control === 'cpu') return { team, control, skill: s };
    return { team, control, skill: s, pace: Math.round((0.6 + r() * 0.9) * 100) / 100, fidget: Math.round((0.25 + r() * 0.7) * 100) / 100 };
  });
  const hats = HATS.map((h) => h.id);
  const skins = SKINS.map((s) => s.id);
  const race = setup.style === 'roperace';
  const s = createWorld({
    seed,
    teams: players.map((p, i) => ({ name: p.team, color: TEAM_COLORS[i % TEAM_COLORS.length], cpu: p.control === 'cpu', hat: pick(hats), skin: r() < 0.5 ? pick(skins) : undefined })),
    scheme: { ...base, tardisPerTeam, roundTime, ...(race ? {} : { mapStyle: setup.map, armour: setup.map === 'sky' && !base.armour ? 30 : base.armour }) },
  });
  const start = encodeWorld(s);
  const drivers = players.map((p) => (p.control === 'cpu' ? new CpuPlayer(p.skill, Infinity) : new HumanPlayer(p as Persona)));
  const frames: InputFrame[] = [];
  const events: SimEvent[] = [];
  const log: [number, SimEvent][] = [];
  const track = momentTracker(s);
  let turns = 1;
  while (s.turn.phase !== 'gameover' && s.tick < MAX_FRAMES) {
    const f = drivers[s.turn.teamIdx].next(s);
    frames.push(f);
    tick(s, f, events);
    track.step(s, events);
    for (const e of events) {
      if (e.t === 'turnStart') turns++;
      if (e.t !== 'terrain' && e.t !== 'bounce') log.push([s.tick, structuredClone(e)]);
    }
    events.length = 0;
  }
  const moments = track.finish(s);
  const packed = packFrames(frames);
  const finished = s.turn.phase === 'gameover';
  const w = s.turn.winner;
  const winnerIdx = w >= 0 ? s.teams.findIndex((t) => t.id === w) : -1;
  const winner = winnerIdx >= 0 ? s.teams[winnerIdx].name : null;
  const mapName = race ? 'Rope Race course' : (MAP_STYLES.find((m) => m.id === setup.map)?.name ?? setup.map);
  const best = [...moments].sort((a, b) => b.score - a.score);
  return {
    events: log,
    match: {
      seed,
      teams: setup.teams,
      style: setup.style,
      map: setup.map,
      ticks: s.tick,
      finished,
      winner,
      score: best.slice(0, 5).reduce((n, m) => n + m.score, 0) + (finished ? 50 : 0),
      moments,
      replay: {
        v: 1,
        at: Date.UTC(2026, 11, 1),
        title: setup.teams > 3 ? `${setup.teams} teams` : s.teams.map((t) => t.name).join(' vs '),
        summary: `${mapName} · ${winner ? `${winner} won` : 'a draw'}`,
        start,
        frames: packed,
        ticks: frames.length,
      },
      setup: {
        ...setup,
        simulated: true,
        players,
        tardisPerTeam,
        roundTime,
        turns,
        winnerControl: winnerIdx >= 0 ? players[winnerIdx].control : null,
        verified: playsOutAgain(start, packed, s),
        commit,
      },
    },
  };
}

/** Does the saved replay, played from the start, end in the same world? */
function playsOutAgain(start: string, packed: unknown, end: WorldState): boolean {
  const s = decodeWorld(start);
  const events: SimEvent[] = [];
  for (const f of unpackFrames(packed, cleanFrame) ?? []) {
    tick(s, f, events);
    events.length = 0;
  }
  return s.tick === end.tick && hashWorld(s) === hashWorld(end);
}

/** A setup, tried until a match finishes inside the replay limit. */
export function recordSetup(setup: Setup, commit = '', attempts = 5): Played {
  let p = playSetup(setup, 0, commit);
  for (let a = 1; a < attempts && !p.match.finished; a++) p = playSetup(setup, a, commit);
  return p;
}

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

function save(out: string, p: Played): void {
  writeFileSync(join(out, 'events', `${p.match.seed}.jsonl.gz`), gzipSync(p.events.map((e) => JSON.stringify(e)).join('\n')));
  // The match last: its file is what marks the setup as done.
  writeFileSync(join(out, 'matches', `${p.match.seed}.json`), JSON.stringify(p.match));
}

function saved(out: string): RecordedMatch[] {
  const dir = join(out, 'matches');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as RecordedMatch);
}

/** index.csv (one line a match, for picking footage in a spreadsheet) and index.json (with the best moments of all). */
function writeIndex(out: string): RecordedMatch[] {
  const all = saved(out).sort((a, b) => a.setup.id.localeCompare(b.setup.id));
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = all.map((m) => {
    const best = m.moments.reduce<(typeof m.moments)[number] | null>((a, b) => (!a || b.score > a.score ? b : a), null);
    return [m.seed, MODE_NAMES[m.setup.mode], m.style, m.map, m.teams, m.setup.tardisPerTeam, m.setup.turns, (m.ticks / 50 / 60).toFixed(1), m.finished, m.winner, m.setup.winnerControl, m.score, m.moments.length, best?.label, best?.score, m.setup.verified, m.setup.id]
      .map(cell)
      .join(',');
  });
  const head = ['seed', 'mode', 'style', 'map', 'teams', 'tardis_per_team', 'turns', 'minutes', 'finished', 'winner', 'winner_control', 'score', 'moments', 'best_moment', 'best_score', 'replay_verified', 'setup_id'].map(cell).join(',');
  writeFileSync(join(out, 'index.csv'), [head, ...rows].join('\n') + '\n');
  const topMoments = all
    .flatMap((m) => m.moments.map((x) => ({ seed: m.seed, mode: m.setup.mode, teams: m.teams, map: m.map, style: m.style, ...x })))
    .sort((a, b) => b.score - a.score)
    .slice(0, 300);
  writeFileSync(join(out, 'index.json'), JSON.stringify({ made: new Date().toISOString(), simulatedPlayers: true, matches: all.length, topMoments }, null, 2));
  return all;
}

async function main(): Promise<void> {
  const out = arg('out', 'store/videos/raw');
  const modes = arg('modes', 'hvh,hvcpu').split(',') as Mode[];
  const styles = arg('styles', SCHEME_PRESETS.map((p) => p.id).join(',')).split(',');
  const maps = arg('maps', MAP_STYLES.map((m) => m.id).join(',')).split(',');
  const [lo, hi = lo] = arg('teams', '2-10').split('-').map(Number);
  const teams = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const setups = allSetups(modes, styles, maps, teams, Number(arg('rounds', '1')));
  let commit = 'unknown';
  try {
    commit = execFileSync('git', ['log', '-1', '--format=%h', '--', 'src']).toString().trim();
  } catch {
    // No git here: the footage is only marked as unknown.
  }

  // A worker: records the setups it's asked for, one at a time.
  if (process.argv.includes('--worker')) {
    process.on('message', (setup: Setup) => {
      const p = recordSetup(setup, arg('commit', ''));
      save(out, p);
      const m = p.match;
      process.send!(`${m.setup.id}: ${(m.ticks / 50 / 60).toFixed(1)} min, ${m.setup.turns} turns, ${m.finished ? (m.winner ?? 'a draw') : 'NOT FINISHED'}${m.setup.verified ? '' : ', REPLAY DIFFERS'}`);
    });
    process.send!('ready');
    return;
  }

  mkdirSync(join(out, 'matches'), { recursive: true });
  mkdirSync(join(out, 'events'), { recursive: true });
  const done = new Set(saved(out).map((m) => m.setup.id));
  const todo = setups.filter((s) => !done.has(s.id));
  const jobs = Math.max(1, Math.min(Number(arg('jobs', String(Math.max(1, availableParallelism() - 2)))), todo.length));
  console.log(`${setups.length} setups, ${setups.length - todo.length} already recorded; ${todo.length} to play on ${todo.length ? jobs : 0} cores.`);
  const t0 = Date.now();
  let next = 0;
  let count = 0;
  const self = fileURLToPath(import.meta.url);
  if (todo.length) {
    await Promise.all(
      Array.from({ length: jobs }, () => {
        return new Promise<void>((resolve, reject) => {
          const child = fork(self, ['--worker', '--out', out, '--commit', commit]);
          child.on('message', (line: string) => {
            if (line !== 'ready') console.log(`  ${String(++count).padStart(4)}/${todo.length}  ${line}`);
            if (next < todo.length) child.send(todo[next++]);
            else child.disconnect();
          });
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`a worker stopped (${code})`))));
        });
      }),
    );
  }
  const all = writeIndex(out);
  const unfinished = all.filter((m) => !m.finished).length;
  const differs = all.filter((m) => !m.setup.verified).length;
  console.log(`\n${all.length} matches in ${out} (${unfinished} unfinished, ${differs} replays that differ), ${((Date.now() - t0) / 60_000).toFixed(1)} min. List: ${join(out, 'index.csv')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  void main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
