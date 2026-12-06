// Tardi School's maps, as data: the land (rounded blocks), where you start,
// where each target dummy stands and how much it takes to pop it. A lesson is
// a practice match (you can't be hurt, ammo never runs out, dummies don't
// fight back, and it ends when they're all popped) on one of these.

import { createTerrain, surfaceBelow, type Terrain } from '../sim/terrain/terrain';
import { encodeCustomMap } from '../sim/terrain/custom';
import { presetScheme } from '../sim/schemes';
import { TARDI_R, createWorld, type TeamConfig } from '../sim/world';
import type { WorldState } from '../sim/types';
import type { LessonId } from './lessons';

/** A block of land: left, top, right, bottom. */
type Block = readonly [number, number, number, number];
/** Where someone stands: x, and the height to look down from for the ground. */
interface Spot {
  x: number;
  from: number;
}

export interface LessonMap {
  w: number;
  h: number;
  land: Block[];
  you: Spot;
  dummies: (Spot & { hp: number })[];
}

const H = 700;
/** Deeper than the map: ground that goes down into the sea. */
const SEA_BED = H;

export const LESSON_MAPS: Record<LessonId, LessonMap> = {
  // Left to right: a post out in the sea, two ledges in the air, you, a wall
  // with a dummy behind it, and a row of three at the far end.
  first: {
    w: 1500,
    h: H,
    land: [
      [70, 450, 112, SEA_BED],
      [220, 450, 1420, SEA_BED],
      [684, 372, 712, 460],
      [628, 372, 668, 382],
      [573, 310, 612, 320],
    ],
    you: { x: 420, from: 380 },
    dummies: [
      { x: 91, from: 380, hp: 20 },
      { x: 770, from: 380, hp: 20 },
      // (Low health: a shot that clips the ledge still pops them.)
      { x: 636, from: 340, hp: 8 },
      { x: 580, from: 270, hp: 8 },
      { x: 1090, from: 380, hp: 12 },
      { x: 1116, from: 380, hp: 12 },
      { x: 1142, from: 380, hp: 12 },
    ],
  },
  // A long open shot into the wind, then one hiding behind a tall wall.
  wind: {
    w: 1500,
    h: H,
    land: [
      [120, 450, 1380, SEA_BED],
      [760, 340, 788, 460],
    ],
    you: { x: 330, from: 380 },
    dummies: [
      { x: 640, from: 380, hp: 25 },
      { x: 1110, from: 380, hp: 25 },
    ],
  },
  // A huddle behind a low wall.
  cluster: {
    w: 1300,
    h: H,
    land: [
      [120, 450, 1180, SEA_BED],
      [610, 404, 636, 460],
    ],
    you: { x: 340, from: 380 },
    dummies: [
      { x: 720, from: 380, hp: 10 },
      { x: 748, from: 380, hp: 10 },
      { x: 776, from: 380, hp: 10 },
    ],
  },
  // One by the right-hand edge, one by the left.
  punch: {
    w: 1100,
    h: H,
    land: [[220, 450, 800, SEA_BED]],
    you: { x: 520, from: 380 },
    dummies: [
      { x: 780, from: 380, hp: 30 },
      { x: 242, from: 380, hp: 30 },
    ],
  },
};

/** A block with its corners rounded off. */
function fill(t: Terrain, [x0, y0, x1, y1]: Block, r = 8): void {
  for (let y = y0; y < Math.min(y1, t.h); y++) {
    for (let x = x0; x < x1; x++) {
      const dx = Math.max(x0 + r - x, x - (x1 - 1 - r), 0);
      const dy = Math.max(y0 + r - y, 0);
      if (dx * dx + dy * dy <= r * r) t.mask[y * t.w + x] = 1;
    }
  }
}

/** The lesson's world, ready to play: you first, then the dummies in the order listed. */
export function lessonWorld(id: LessonId, player: TeamConfig): WorldState {
  const map = LESSON_MAPS[id];
  const land = createTerrain(map.w, map.h);
  for (const b of map.land) fill(land, b);
  const dummies: TeamConfig = {
    name: 'Target Dummy',
    color: 0x9aa4ad,
    cpu: true,
    names: map.dummies.map((_, i) => (i ? `Dummy ${i + 1}` : 'Dummy')),
    hat: 'beanie',
    skin: 'classic',
    aim: 'classic',
    fx: 'classic',
  };
  const s = createWorld({
    seed: 20241,
    firstTeam: 0,
    teams: [{ ...player, cpu: false, names: player.names?.slice(0, 1) }, dummies],
    scheme: {
      ...presetScheme('standard'),
      practiceTargets: map.dummies.length,
      customMap: encodeCustomMap(land),
      turnTime: 300,
      retreatTime: 3,
      mines: 0,
      drums: 0,
      crateChance: 0,
      windMax: 0, // the coach blows the wind itself, in the wind lesson
      roundTime: 60,
      supers: 0,
      weapons: undefined,
      mapStyle: 'islands',
      weather: false,
    },
  });
  const place = (tardiId: number, spot: Spot, facing: 1 | -1) => {
    const x = s.tardis.find((t) => t.id === tardiId)!;
    x.x = spot.x;
    x.y = surfaceBelow(s.terrain, spot.x, spot.from) - TARDI_R - 1;
    x.fallStartY = x.y;
    x.facing = facing;
    return x;
  };
  const me = place(s.teams[0].tardiIds[0], map.you, 1);
  s.practice = { x: me.x, y: me.y, popped: 0 };
  s.teams[1].tardiIds.forEach((tardiId, i) => {
    const spot = map.dummies[i];
    place(tardiId, spot, spot.x < map.you.x ? 1 : -1).hp = spot.hp;
  });
  return s;
}
