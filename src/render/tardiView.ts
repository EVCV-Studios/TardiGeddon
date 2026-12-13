// Vector-cartoon tardigrade, drawn from layered shapes so cosmetics
// (hats, colours) can be swapped as extra layers, and the face can react.

import { tardiLabel } from '../net/blocked';
import { Container, Graphics, Text } from 'pixi.js';
import type { Tardi } from '../sim/types';
import { PALETTE, VIEW, hex } from './palette';
import { mixColor } from './cosmetics';
import { drawHatPixi, isGoldHat } from './hats';
import { dancePose } from './finales';
import { patternMarks, skinById, type SkinDef } from './skins';

const O = PALETTE.outline;

export function drawTardiBody(g: Graphics, teamColor: number, skinId = 'classic'): void {
  const skin = skinById(skinId);
  // Back legs (darker, behind the body)
  for (const lx of [-5, 4]) {
    g.roundRect(lx - 1.6, 1, 3.4, 6.5, 1.6).fill(skin.shade).stroke({ width: 1.2, color: O });
  }
  // Body: plump segmented capsule
  g.ellipse(0, -1, 12, 7.5).fill(skin.body).stroke({ width: 1.6, color: O });
  // Skin pattern (spots, stripes...)
  const marks = patternMarks(skin.pattern);
  for (const [x0, y0, x1, y1] of marks.stripes) g.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 1.6, color: skin.mark, cap: 'round' });
  for (const [x, y, r] of marks.circles) g.circle(x, y, r).fill(skin.mark);
  // Belly shade
  g.ellipse(-1, 2.5, 9, 3).fill({ color: skin.shade, alpha: 0.55 });
  // Segment creases
  for (const sx of [-6, -1.5, 3]) {
    g.moveTo(sx, -7).quadraticCurveTo(sx - 1.5, -2, sx, 2).stroke({ width: 0.9, color: skin.shade });
  }
  // Team collar: a band in the team colour behind the head, so every team looks different whatever the skin.
  g.moveTo(0, -8.4).quadraticCurveTo(-1.6, -1, 0, 6.4).lineTo(3, 6.1).quadraticCurveTo(1.4, -1, 3, -8.1).closePath();
  g.fill(teamColor).stroke({ width: 1, color: O });
}

/**
 * What the face is showing: the tardi reacts to what happens to it (looks only,
 * the same for everyone). Picked by the renderer each frame (reactionFor).
 */
export type Reaction = 'normal' | 'blink' | 'aim' | 'hurt' | 'fall' | 'win' | 'oops';

/** The two eyes: back one smaller (x, y, radius), in body units. */
const EYES = [
  [4.5, -4.5, 2.1],
  [7.6, -3.8, 2.7],
] as const;

/** The eye's top covered by its lid, down to `frac` of the way (0 none, 1 shut). */
function lid(g: Graphics, x: number, y: number, r: number, frac: number, color: number): void {
  const dy = -r + 2 * r * frac;
  const phi = Math.asin(Math.max(-1, Math.min(1, dy / r)));
  g.moveTo(x - Math.cos(phi) * r, y + dy).arc(x, y, r, Math.PI - phi, 2 * Math.PI + phi).closePath();
  g.fill(color).stroke({ width: 0.9, color: O });
}

/** Dizzy: a spiral where the pupil was. */
function spiral(g: Graphics, x: number, y: number, r: number): void {
  const turns = 2.2 * Math.PI * 2;
  g.moveTo(x, y);
  for (let a = 0.3; a <= turns; a += 0.3) {
    const k = (a / turns) * r * 0.85;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.stroke({ width: 0.7, color: O, cap: 'round' });
}

type Eye = readonly [number, number, number];

/** Where each face's eyes sit (x, y, radius), back eye first. */
const FACE_EYES: Record<string, readonly Eye[]> = {
  cyclops: [[6.4, -4.6, 3.5]],
  derp: [[4.2, -4.9, 1.7], [7.7, -3.6, 3.1]],
  sparkle: [[4.4, -4.7, 2.4], [7.7, -3.8, 3.1]],
};

/** Cool shades: two dark lenses on a bar, with a strap round the back. */
function shades(g: Graphics, eyes: readonly Eye[], dy: number, tilt: number, shine: boolean): void {
  g.moveTo(1, -5.5 + dy).lineTo(eyes[0][0], eyes[0][1] + dy - tilt).stroke({ width: 0.9, color: O });
  for (const [i, [x, y, r]] of eyes.entries()) {
    const yy = y + dy + (i ? tilt : -tilt);
    g.roundRect(x - r * 1.05, yy - r * 0.75, r * 2.1, r * 1.5, r * 0.6).fill(0x1d1420).stroke({ width: 0.9, color: O });
    if (shine) g.moveTo(x - r * 0.5, yy - r * 0.2).lineTo(x - r * 0.1, yy - r * 0.5).stroke({ width: 0.6, color: 0xffffff, cap: 'round' });
  }
  const [[x0, y0, r0], [x1, y1, r1]] = [eyes[0], eyes[eyes.length - 1]];
  g.moveTo(x0 + r0, y0 + dy - tilt).lineTo(x1 - r1, y1 + dy + tilt).stroke({ width: 1, color: 0x1d1420 });
}

/** Grumpy's heavy brows, sloping down towards the snout. */
function brows(g: Graphics, eyes: readonly Eye[], up = 0): void {
  for (const [x, y, r] of eyes) {
    g.moveTo(x - r * 1.05, y - r * 1.25 - up).lineTo(x + r * 1.05, y - r * 0.55 - up).stroke({ width: 1.5, color: O, cap: 'round' });
  }
}

/** Eyes and mouth for a reaction (in front of the body, under the hat), in the team's face (render/faces.ts). */
export function drawFace(g: Graphics, reaction: Reaction, skinId = 'classic', face = 'classic'): void {
  const skin = skinById(skinId);
  const eyes = FACE_EYES[face] ?? EYES;
  // Round mouth / snout: wide open when falling, pursed when hit.
  const [mr, mh] = reaction === 'fall' ? [2.9, 1.7] : reaction === 'hurt' ? [2.2, 0.5] : reaction === 'aim' ? [2.1, 0.6] : reaction === 'win' ? [2.4, 1.1] : face === 'grumpy' ? [2.2, 0.5] : [2.4, 0.9];
  g.circle(11.5, 0.5, mr).fill(skin.mouth).stroke({ width: 1.2, color: O });
  g.circle(11.9, 0.5, mh).fill(O);
  // Derp: the tongue's always out a bit.
  if (face === 'derp' && reaction !== 'hurt' && reaction !== 'aim') g.ellipse(12.2, 2.9, 1.1, 1.5).fill(0xff7a95).stroke({ width: 0.7, color: O });
  if (reaction === 'oops') {
    // An own goal: eyes squeezed shut (> <) (or hidden behind the shades), red cheeks and a drop of sweat.
    g.ellipse(6.6, 0, 2.1, 1.2).fill({ color: 0xff6f8a, alpha: 0.85 });
    if (face === 'shades') shades(g, eyes, 0.6, 0.5, false);
    else {
      for (const [i, [x, y, r0]] of eyes.entries()) {
        const r = r0 * 0.8;
        const d = i || eyes.length === 1 ? -1 : 1;
        g.moveTo(x - d * r, y - r * 0.8).lineTo(x + d * r * 0.6, y).lineTo(x - d * r, y + r * 0.8).stroke({ width: 1.2, color: O, cap: 'round', join: 'round' });
      }
    }
    g.moveTo(1.5, -9.5).quadraticCurveTo(0.2, -7.4, 1.5, -6.6).quadraticCurveTo(2.8, -7.4, 1.5, -9.5).fill(0x7cc4ff).stroke({ width: 0.6, color: O });
    return;
  }
  if (reaction === 'win') {
    // Happy: eyes squeezed into arcs, and blushing (cool shades just gleam; grumpy is secretly pleased).
    g.ellipse(6.6, 0, 1.9, 1.1).fill({ color: 0xff8fa3, alpha: 0.75 });
    if (face === 'shades') {
      shades(g, eyes, 0, 0, true);
      g.star(eyes[1][0] + 3.6, eyes[1][1] - 2.6, 4, 1.4, 0.5).fill(0xffffff).stroke({ width: 0.5, color: O });
      return;
    }
    for (const [x, y, r0] of eyes) {
      const r = r0 * 0.85;
      g.moveTo(x - r, y + r * 0.35).quadraticCurveTo(x, y - r * 1.1, x + r, y + r * 0.35).stroke({ width: 1.3, color: O, cap: 'round' });
    }
    if (face === 'grumpy') brows(g, eyes, 0.6);
    if (face === 'sparkle') g.star(eyes[1][0] + 3.4, eyes[1][1] - 3, 4, 1.3, 0.45).fill(0xfff3a0).stroke({ width: 0.5, color: O });
    return;
  }
  if (face === 'shades' && reaction !== 'fall') {
    // Unbothered: the shades stay on (knocked crooked by a hit).
    shades(g, eyes, 0, reaction === 'hurt' ? 0.8 : 0, reaction === 'aim');
    if (reaction === 'hurt') spiral(g, eyes[0][0] - 3.2, eyes[0][1] - 3, 1.4);
    return;
  }
  for (const [i, [x, y, r0]] of eyes.entries()) {
    const r = reaction === 'fall' ? r0 * 1.15 : r0;
    const front = i === eyes.length - 1;
    g.circle(x, y, r).fill(PALETTE.eyeWhite).stroke({ width: front ? 1.1 : 1, color: O });
    if (reaction === 'hurt') {
      spiral(g, x, y, r);
    } else if (reaction === 'fall') {
      // Panic: tiny pupils.
      g.circle(x, y - r * 0.1, r * 0.28).fill(PALETTE.pupil);
    } else if (reaction === 'aim') {
      // Squinting forward along the shot.
      g.circle(x + r * 0.42, y + r * 0.1, r * 0.48).fill(PALETTE.pupil);
      lid(g, x, y, r, face === 'sleepy' ? 0.6 : 0.42, skin.body);
    } else if (face === 'derp') {
      // Each eye looking its own way.
      g.circle(x + (front ? -r * 0.35 : r * 0.3), y + (front ? r * 0.35 : -r * 0.35), r * 0.45).fill(PALETTE.pupil);
      if (reaction === 'blink') lid(g, x, y, r, 1, skin.body);
    } else if (face === 'sparkle') {
      // Big shiny pupils with two highlights.
      g.circle(x + r * 0.15, y + r * 0.1, r * 0.62).fill(PALETTE.pupil);
      g.circle(x + r * 0.35, y - r * 0.2, r * 0.24).fill(PALETTE.eyeWhite);
      g.circle(x - r * 0.1, y + r * 0.35, r * 0.12).fill(PALETTE.eyeWhite);
      if (front) for (const a of [-0.9, -0.5, -0.1]) g.moveTo(x + Math.sin(a) * r, y - Math.cos(a) * r).lineTo(x + Math.sin(a) * r * 1.45, y - Math.cos(a) * r * 1.45).stroke({ width: 0.7, color: O, cap: 'round' });
      if (reaction === 'blink') lid(g, x, y, r, 1, skin.body);
    } else {
      const big = eyes.length === 1 ? 1.9 : front ? 1.4 : 1.1;
      g.circle(x + (front ? 0.7 : 0.5), y + (front ? 0.2 : 0.1), big).fill(PALETTE.pupil);
      if (front) g.circle(x + 1.1, y - 0.4, big * 0.36).fill(PALETTE.eyeWhite);
      const shut = reaction === 'blink' ? 1 : face === 'sleepy' ? 0.55 : face === 'grumpy' ? 0.3 : 0;
      if (shut) lid(g, x, y, r, shut, skin.body);
    }
  }
  if (face === 'grumpy' && reaction !== 'fall') brows(g, eyes);
  if (face === 'sleepy' && reaction === 'normal') {
    // A little z floating off.
    g.moveTo(1.2, -10.5).lineTo(3, -10.5).lineTo(1.2, -8.8).lineTo(3, -8.8).stroke({ width: 0.7, color: O, cap: 'round', join: 'round' });
  }
}

/** How long a reaction pops (grows, then settles) when it starts, in seconds. */
const POP_TIME = 0.45;

/** Steel armour plates riveted over the back. */
function drawPlates(g: Graphics): void {
  for (const [x, w] of [[-10, 5.5], [-5.5, 5.5], [-1, 4.5]] as const) {
    g.moveTo(x, -4.5).quadraticCurveTo(x + w / 2, -9.8, x + w, -4.5).lineTo(x + w, -2.5).quadraticCurveTo(x + w / 2, -6.5, x, -2.5).closePath();
    g.fill(0xaab6c6).stroke({ width: 1, color: O });
    g.circle(x + w / 2, -6.2, 0.6).fill(0x5d6678);
  }
}

/** Leaf canopy with silk strings, drawn above the tardi's origin. */
export function drawLeafChute(g: Graphics): void {
  g.moveTo(-8, -6).lineTo(-15, -26).moveTo(8, -6).lineTo(15, -26).moveTo(0, -8).lineTo(0, -28);
  g.stroke({ width: 1, color: O, alpha: 0.7 });
  g.moveTo(-24, -26).quadraticCurveTo(0, -52, 24, -26).quadraticCurveTo(0, -34, -24, -26).closePath();
  g.fill(0x6fcf4a).stroke({ width: 1.6, color: O });
  g.moveTo(-20, -28).quadraticCurveTo(0, -38, 20, -28).stroke({ width: 1, color: 0x2e5a1c });
  for (const x of [-12, -4, 4, 12]) g.moveTo(x * 0.4, -36).lineTo(x, -30).stroke({ width: 0.9, color: 0x2e5a1c });
}

/**
 * The team's parachute (render/gear.ts CHUTES), drawn above the tardi's origin.
 * Looks only: they all fall exactly the same.
 */
/** How a name tag's letters look on its plate (render/gear.ts TAGS). High contrast keeps its own black edge. */
export function tagText(id: string, teamColor: number): { fill: string; stroke: string; width: number } {
  switch (id) {
    case 'bubble': return { fill: hex(teamColor), stroke: '#1b1016', width: 2 };
    case 'wood': return { fill: '#fff3d6', stroke: '#4a2a14', width: 3 };
    case 'ribbon': return { fill: '#ffffff', stroke: '#1b1016', width: 3 };
    case 'neon': return { fill: hex(mixColor(teamColor, 0xffffff, 0.65)), stroke: hex(teamColor), width: 2 };
    case 'gold': return { fill: '#5a3a06', stroke: '#fff2b0', width: 2 };
    default: return { fill: hex(teamColor), stroke: '#1b1016', width: 3 };
  }
}

/**
 * The plate behind a name tag, w × h, with its bottom centre at (0, 0) where the name sits
 * (render/gear.ts TAGS; classic has none). Looks only.
 */
export function drawTag(g: Graphics, id: string, w: number, h: number, teamColor: number): void {
  const ink = PALETTE.outline;
  const [x0, x1, y0, y1] = [-w / 2 - 5, w / 2 + 5, -h - 1, 2];
  switch (id) {
    case 'bubble':
      g.roundRect(x0, y0, x1 - x0, y1 - y0, 6).fill(0xffffff).stroke({ width: 1.6, color: ink });
      g.poly([-4, y1 - 0.8, 4, y1 - 0.8, 0, y1 + 5]).fill(0xffffff);
      g.moveTo(-4, y1).lineTo(0, y1 + 5).lineTo(4, y1).stroke({ width: 1.6, color: ink });
      return;
    case 'wood':
      g.rect(x0, y0, x1 - x0, y1 - y0).fill(0xa8703c).stroke({ width: 1.6, color: 0x4a2a14 });
      for (const f of [0.3, 0.68]) g.moveTo(x0 + 3, y0 + (y1 - y0) * f).lineTo(x1 - 3, y0 + (y1 - y0) * f + 0.6).stroke({ width: 0.8, color: 0x7a4a22, alpha: 0.8 });
      for (const x of [x0 + 2.6, x1 - 2.6]) g.circle(x, (y0 + y1) / 2, 1.1).fill(0x3a3036);
      return;
    case 'ribbon': {
      const m = (y0 + y1) / 2;
      g.poly([x0 - 7, y0 + 2, x0 + 2, y0 + 2, x0 + 2, y1 + 2, x0 - 7, y1 + 2, x0 - 4, m + 2]).fill(mixColor(teamColor, 0x000000, 0.3)).stroke({ width: 1.4, color: ink });
      g.poly([x1 + 7, y0 + 2, x1 - 2, y0 + 2, x1 - 2, y1 + 2, x1 + 7, y1 + 2, x1 + 4, m + 2]).fill(mixColor(teamColor, 0x000000, 0.3)).stroke({ width: 1.4, color: ink });
      g.rect(x0, y0, x1 - x0, y1 - y0).fill(teamColor).stroke({ width: 1.6, color: ink });
      return;
    }
    case 'neon':
      g.roundRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4, 7).stroke({ width: 5, color: teamColor, alpha: 0.25 });
      g.roundRect(x0, y0, x1 - x0, y1 - y0, 5).fill({ color: 0x1b1016, alpha: 0.8 }).stroke({ width: 1.6, color: mixColor(teamColor, 0xffffff, 0.5) });
      return;
    case 'gold':
      g.roundRect(x0, y0, x1 - x0, y1 - y0, 3).fill(0xe0b23a).stroke({ width: 1.6, color: 0x7a5a12 });
      g.moveTo(x0 + 3, y0 + 2).lineTo(x1 - 3, y0 + 2).stroke({ width: 1, color: 0xfff2b0, alpha: 0.9 });
      for (const x of [x0 + 2.8, x1 - 2.8]) g.circle(x, (y0 + y1) / 2, 1).fill(0x7a5a12);
      return;
  }
}

export function drawChute(g: Graphics, id = 'classic', teamColor = 0xe04848): void {
  const strings = () => g.moveTo(-8, -6).lineTo(-15, -26).moveTo(8, -6).lineTo(15, -26).moveTo(0, -8).lineTo(0, -28).stroke({ width: 1, color: O, alpha: 0.7 });
  switch (id) {
    case 'umbrella': {
      // A handle up to an umbrella in the team colour, with darker panels.
      g.moveTo(0, -4).lineTo(0, -44).stroke({ width: 1.6, color: O });
      g.moveTo(0, -4).arc(-2.5, -4, 2.5, 0, Math.PI).stroke({ width: 1.6, color: O });
      g.moveTo(-26, -30).quadraticCurveTo(0, -60, 26, -30);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(19.5 - i * 13, -35, 13 - i * 13, -30);
      g.closePath().fill(teamColor).stroke({ width: 1.6, color: O });
      for (const x of [-13, 0, 13]) g.moveTo(0, -45).lineTo(x, -30).stroke({ width: 1, color: O, alpha: 0.45 });
      g.circle(0, -45.5, 1.6).fill(O);
      return;
    }
    case 'dandelion': {
      // A dandelion seed head: a stem and a puff of white seeds.
      g.moveTo(0, -6).quadraticCurveTo(2, -20, 0, -32).stroke({ width: 1.6, color: 0x5aa83a });
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        const [x, y] = [Math.cos(a) * 18, -34 + Math.sin(a) * 16];
        g.moveTo(0, -34).lineTo(x, y).stroke({ width: 0.8, color: 0xcfd6dc });
        g.circle(x, y, 2.4).fill(0xffffff).stroke({ width: 0.6, color: 0xb8c2cc });
      }
      g.circle(0, -34, 2.2).fill(0xc9a36a).stroke({ width: 0.8, color: O });
      return;
    }
    case 'balloons': {
      // Three balloons on strings: the team colour, yellow and sky blue.
      const balls: [number, number, number][] = [[-11, -36, teamColor], [0, -46, 0xffd84a], [11, -36, 0x7cc4ff]];
      for (const [x, y] of balls) g.moveTo(0, -6).quadraticCurveTo(x * 0.4, -18, x, y + 9).stroke({ width: 0.9, color: O, alpha: 0.7 });
      for (const [x, y, c] of balls) {
        g.ellipse(x, y, 7.5, 9).fill(c).stroke({ width: 1.4, color: O });
        g.ellipse(x - 2.6, y - 3.2, 1.6, 2.6).fill({ color: 0xffffff, alpha: 0.7 });
        g.poly([x - 1.5, y + 9.6, x + 1.5, y + 9.6, x, y + 8]).fill(c).stroke({ width: 0.8, color: O });
      }
      return;
    }
    case 'mushroom': {
      // A spotty red toadstool cap.
      strings();
      g.moveTo(-26, -27).quadraticCurveTo(-24, -54, 0, -54).quadraticCurveTo(24, -54, 26, -27).quadraticCurveTo(0, -32, -26, -27).closePath();
      g.fill(0xe04848).stroke({ width: 1.6, color: O });
      for (const [x, y, r] of [[-13, -38, 3.6], [0, -46, 4.2], [13, -38, 3.6], [-4, -33, 2.4], [8, -31, 2.2]] as const) g.circle(x, y, r).fill(0xfff6e8);
      return;
    }
    case 'jellyfish': {
      // A see-through pink bell, its wavy tentacles holding on.
      for (const x0 of [-14, -6, 2, 10]) {
        g.moveTo(x0 + 2, -28);
        for (let y = -28; y <= -8; y += 4) g.lineTo(x0 * 0.5 + 2 + Math.sin(y * 0.6 + x0) * 2.4, y);
        g.stroke({ width: 1.3, color: 0xd76fb4, alpha: 0.9 });
      }
      g.moveTo(-22, -27).quadraticCurveTo(-22, -52, 0, -52).quadraticCurveTo(22, -52, 22, -27);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(16.5 - i * 11, -23, 11 - i * 11, -27);
      g.closePath().fill({ color: 0xf6a8d8, alpha: 0.85 }).stroke({ width: 1.6, color: O });
      g.ellipse(-8, -42, 4, 2.4).fill({ color: 0xffffff, alpha: 0.55 });
      g.circle(-5, -34, 1.3).fill(O);
      g.circle(5, -34, 1.3).fill(O);
      g.moveTo(-2, -31).quadraticCurveTo(0, -29.5, 2, -31).stroke({ width: 0.9, color: O });
      return;
    }
    default:
      drawLeafChute(g);
  }
}

/** Cosmetic moods layered over the normal animation. */
export type Mood = 'none' | 'dance' | 'teeter';

export class TardiView {
  readonly root = new Container();
  mood: Mood = 'none';
  /** Which way a teetering tardi is about to fall (-1 left, 1 right). */
  teeterDir = 1;
  /** 0..1 while curling up into a tun before popping (comedy death), else -1. */
  dying = -1;
  private body = new Container();
  private legs = new Graphics();
  private label: Text;
  /** Raised this far so it doesn't sit on top of a neighbour's name (set by the renderer each frame). */
  labelLift = 0;
  /** The name tag's width (for spotting overlaps). */
  get labelWidth(): number {
    return this.label.visible ? this.label.width : 0;
  }
  /** The plate behind the name (drawTag), following the name about. */
  private tagPlate = new Graphics();
  private hpText: Text;
  private shownHp: number;
  private chute = new Graphics();
  /** Armour plates over the back (Scheme.armour), shown while any are left. */
  private plates = new Graphics();
  /** A gold hat's twinkle (render/hats.ts GOLD_HATS). */
  private glint = new Graphics();
  private armourText: Text;
  private shownArmour: number;
  private skin: SkinDef;
  /** Eyes and mouth: redrawn when the reaction changes. */
  private face = new Graphics();
  private shownReaction: Reaction | null = null;
  /** When the current reaction started (for the pop). */
  private reactionAt = -99;
  /** What the face shows now (set by the renderer each frame). */
  reaction: Reaction = 'normal';

  private drawReaction(r: Reaction): void {
    this.face.clear();
    drawFace(this.face, r, this.skin.id, this.faceId);
    this.shownReaction = r;
  }

  constructor(
    t: Tardi,
    teamColor: number,
    hat = 'beanie',
    skin = 'classic',
    /** Victory dance (render/finales.ts). */
    private dance = 'classic',
    /** Colour-blind mode: the team's symbol before its name ('' otherwise). */
    private symbol = '',
    /** The team's face (render/faces.ts). */
    private faceId = 'classic',
    /** The team's parachute (render/gear.ts). */
    private chuteId = 'classic',
    /** The team's name tag (render/gear.ts). */
    private tagId = 'classic',
  ) {
    this.skin = skinById(skin);
    const g = new Graphics();
    drawTardiBody(g, teamColor, skin);
    // The face sits on its own layer (it changes with reactions), pivoting round the eyes for the pop.
    this.face.pivot.set(7, -3);
    this.face.position.set(7, -3);
    this.drawReaction('normal');
    const hatLayer = new Graphics();
    drawHatPixi(hatLayer, hat, teamColor, 2.5, -6.6, 4);
    // A gold hat twinkles now and then.
    if (isGoldHat(hat)) {
      const q = 0.9;
      this.glint.poly([0, -3.4, q, -q, 3.4, 0, q, q, 0, 3.4, -q, q, -3.4, 0, -q, -q]).fill(0xffffff);
      this.glint.position.set(6, -12);
      hatLayer.addChild(this.glint);
    }
    drawPlates(this.plates);
    this.body.addChild(g, this.face, hatLayer, this.plates, this.legs);
    // Lift the art so the claws rest on the physics circle's bottom.
    this.body.y = -2;
    this.root.addChild(this.body);
    drawChute(this.chute, this.chuteId, teamColor);
    this.chute.visible = false;
    this.root.addChild(this.chute);
    const style = {
      fontFamily: 'Luckiest Guy, Arial Black, Hiragino Maru Gothic ProN, Yu Gothic, Noto Sans JP, sans-serif',
      // High contrast: bigger letters on a thicker black edge.
      fontSize: VIEW.highContrast ? 14 : 12,
      fill: hex(teamColor),
      stroke: { color: VIEW.highContrast ? '#000000' : '#1b1016', width: VIEW.highContrast ? 5 : 3, join: 'round' as const },
      letterSpacing: 0.5,
    };
    const tag = tagText(this.tagId, teamColor);
    this.label = new Text({
      text: this.symbol + tardiLabel(t),
      style: VIEW.highContrast ? style : { ...style, fill: tag.fill, stroke: { ...style.stroke, color: tag.stroke, width: tag.width } },
    });
    this.label.anchor.set(0.5, 1);
    this.label.position.set(0, -30);
    this.label.resolution = 3;
    this.hpText = new Text({ text: String(t.hp), style: { ...style, fontSize: 12 } });
    this.hpText.anchor.set(0.5, 1);
    this.hpText.position.set(0, -17);
    this.hpText.resolution = 3;
    this.armourText = new Text({ text: '', style: { ...style, fontSize: 10, fill: '#c9d4e4' } });
    this.armourText.anchor.set(0, 1);
    this.armourText.resolution = 3;
    drawTag(this.tagPlate, this.tagId, this.label.width, this.label.height, teamColor);
    this.root.addChild(this.tagPlate, this.label, this.hpText, this.armourText);
    this.shownHp = t.hp;
    this.shownArmour = -1;
  }

  update(t: Tardi, x: number, y: number, time: number, active: boolean, showLabels: boolean, words = 1): void {
    if (this.glint.parent) {
      // A quick flash every couple of seconds (held still in calm mode).
      const k = (time * 0.55 + t.id * 0.37) % 1;
      const s = VIEW.calm ? 0.8 : k < 0.18 ? Math.sin((k / 0.18) * Math.PI) : 0;
      this.glint.scale.set(s);
      this.glint.rotation = k * 3;
    }
    this.root.position.set(x, y);
    this.body.scale.x = t.facing;
    // Breathing / bobbing
    const breathe = 1 + Math.sin(time * 3 + t.id) * 0.03;
    this.body.scale.y = breathe;
    // Tumbling when blown up; spinning round when the tornado has it.
    this.body.rotation = t.airborne && t.thrown ? time * 14 + t.id : t.airborne && t.knocked ? Math.sin(time * 12 + t.id) * 0.6 : 0;

    // Front legs, animated by walk position
    const phase = x * 0.5;
    const g = this.legs;
    g.clear();
    const legXs = [-7.5, -2.5, 2, 6.5];
    legXs.forEach((lx, i) => {
      const lift = t.airborne ? -1.5 : Math.max(0, Math.sin(phase + i * 1.6)) * 1.6;
      const sway = t.airborne ? (i - 1.5) * 0.8 : 0;
      g.roundRect(lx - 1.7 + sway, 2, 3.6, 6 - lift, 1.7).fill(this.skin.body).stroke({ width: 1.2, color: O });
      // Claws
      g.moveTo(lx - 1 + sway, 8 - lift).lineTo(lx - 1.6 + sway, 9.2 - lift).stroke({ width: 0.9, color: O });
      g.moveTo(lx + 1 + sway, 8 - lift).lineTo(lx + 1.6 + sway, 9.2 - lift).stroke({ width: 0.9, color: O });
    });

    // Moods (cosmetic): victory dance, teetering on a cliff edge.
    this.body.y = -2;
    this.body.x = 0;
    if (this.mood === 'dance') {
      // The team's victory dance (a cosmetic everyone sees).
      const pose = dancePose(this.dance, time, t.id);
      this.body.y = -2 - pose.lift;
      this.body.x = pose.slide;
      this.body.rotation = pose.rot;
      if (pose.face !== 0) this.body.scale.x = pose.face;
      this.body.scale.y *= pose.squash;
    } else if (this.mood === 'teeter') {
      this.body.rotation = this.teeterDir * (0.15 + Math.abs(Math.sin(time * 9 + t.id)) * 0.35);
    }
    if (this.dying >= 0) {
      // Curl up into a tun, wobbling faster and faster, then pop.
      const d = this.dying;
      this.body.scale.set(t.facing * (1 - 0.45 * d), 1 - 0.35 * d);
      this.body.rotation = Math.sin(time * (10 + d * 30)) * 0.25 * d;
    }

    // The face: a new reaction pops (grows, then settles back); blinks don't.
    if (this.reaction !== this.shownReaction) {
      const big = this.reaction === 'hurt' || this.reaction === 'fall' || this.reaction === 'win' || this.reaction === 'oops';
      if (big && !VIEW.calm) this.reactionAt = time;
      this.drawReaction(this.reaction);
    }
    const since = time - this.reactionAt;
    const pop = since < POP_TIME ? 1 + 0.35 * Math.sin((since / POP_TIME) * Math.PI) : 1;
    this.face.scale.set(pop);

    // Poisoned tardis turn sickly green.
    this.body.tint = t.poison ? 0xa8e890 : 0xffffff;
    this.chute.visible = t.chute;
    if (t.chute) this.chute.rotation = Math.sin(time * 2.5 + t.id) * 0.12;

    if (this.shownHp !== t.hp) {
      this.shownHp = t.hp;
      this.hpText.text = String(t.hp);
    }
    if (this.shownArmour !== t.armour) {
      this.shownArmour = t.armour;
      this.armourText.text = t.armour > 0 ? `+${t.armour}` : '';
      this.plates.visible = t.armour > 0;
    }
    this.label.visible = showLabels;
    this.tagPlate.visible = showLabels;
    this.hpText.visible = showLabels;
    this.armourText.visible = showLabels && t.armour > 0;
    const bounce = (active ? Math.abs(Math.sin(time * 4)) * 3 : 0) + (t.chute ? 34 : 0);
    // `words`: smaller in the world when zoomed right in, so they keep their size on screen.
    for (const part of [this.label, this.tagPlate, this.hpText, this.armourText]) part.scale.set(words);
    this.hpText.y = -17 - bounce;
    this.label.y = this.hpText.y - 13 * words - this.labelLift;
    this.tagPlate.y = this.label.y;
    this.armourText.position.set(this.hpText.width / 2 + 2 * words, this.hpText.y - 0.5 * words);
  }
}
