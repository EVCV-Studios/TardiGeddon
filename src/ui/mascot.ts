// The TardiGeddon mascot as inline SVG (same design as the in-game tardi).

import { hatSvg } from '../render/hats';
import { patternMarks, skinById, type SkinDef } from '../render/skins';
import { hex } from '../render/palette';
import { t } from '../i18n/i18n';

/** Pattern marks, scaled from the in-game body (12 x 7.5 at (0,-1)) to this one (27 x 16 at (0,-2)). */
function patternSvg(skin: SkinDef): string {
  const sx = 27 / 12;
  const sy = 16 / 7.5;
  const X = (x: number) => (x * sx).toFixed(1);
  const Y = (y: number) => ((y + 1) * sy - 2).toFixed(1);
  const m = patternMarks(skin.pattern);
  const c = hex(skin.mark);
  return (
    m.stripes.map(([x0, y0, x1, y1]) => `<line x1="${X(x0)}" y1="${Y(y0)}" x2="${X(x1)}" y2="${Y(y1)}" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`).join('') +
    m.circles.map(([x, y, r]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${(r * sx).toFixed(1)}" fill="${c}" stroke="none"/>`).join('')
  );
}

const INK = '#2b1b24';
const PUPIL = '#1d1420';

/** The body up to the collar, with the given legs in front (x positions). */
function bodySvg(teamColor: number, k: SkinDef, frontLegs: number[]): string {
  const body = hex(k.body);
  const shade = hex(k.shade);
  return `
    <rect x="-17" y="2" width="7" height="15" rx="3.5" fill="${shade}" stroke-width="2"/>
    <rect x="9" y="2" width="7" height="15" rx="3.5" fill="${shade}" stroke-width="2"/>
    <ellipse cx="0" cy="-2" rx="27" ry="16" fill="${body}" stroke-width="3"/>
    ${patternSvg(k)}
    <path d="M0 -17.9 Q-3.6 -2 0 13.8 L6.75 13.2 Q3.15 -2 6.75 -17.2 Z" fill="${hex(teamColor)}" stroke-width="2"/>
    <ellipse cx="-2" cy="6" rx="20" ry="6" fill="${shade}" opacity=".55" stroke="none"/>
    <path d="M-13 -15 q-3 10 0 19 M-3 -17 q-3 11 0 21${frontLegs.length > 2 ? ' M7 -16 q-3 10 0 19' : ''}" fill="none" stroke="${shade}" stroke-width="2"/>
    ${frontLegs.map((x) => `<rect x="${x}" y="5" width="8" height="14" rx="4" fill="${body}" stroke-width="2"/>`).join('')}`;
}

/** An eyelid over the top of an eye, down to `frac` of the way (0 none, 1 shut). */
function lidSvg(x: number, y: number, r: number, frac: number, fill: string): string {
  const dy = -r + 2 * r * frac;
  const w = Math.sqrt(Math.max(0, r * r - dy * dy));
  return `<path d="M${(x - w).toFixed(2)} ${(y + dy).toFixed(2)} A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${(x + w).toFixed(2)} ${(y + dy).toFixed(2)} Z" fill="${fill}" stroke-width="1.6"/>`;
}

type Eye = [number, number, number];
const EYES: Eye[] = [[10, -9, 4.6], [17.5, -8, 6]];

/** Squeezed-shut eyes (> <). */
function squeezedSvg(eyes: Eye[]): string {
  return eyes
    .map(([x, y, r0], i) => {
      const r = r0 * 0.8;
      const d = i ? -1 : 1;
      return `<path d="M${x - d * r} ${y - r * 0.8} L${x + d * r * 0.6} ${y} L${x - d * r} ${y + r * 0.8}" fill="none" stroke-width="2.4"/>`;
    })
    .join('');
}

/** The mouth and eyes of a face (render/faces.ts), as it looks normally. */
export function faceSvg(face: string, k: SkinDef): string {
  const body = hex(k.body);
  const mouth = `<circle cx="26" cy="0" r="5" fill="${hex(k.mouth)}" stroke-width="2.2"/><circle cx="27" cy="0" r="${face === 'grumpy' ? 1.2 : 2}" fill="${INK}" stroke="none"/>`;
  const classic = (eyes: Eye[], pupil = (x: number, y: number, r: number, i: number) => `<circle cx="${x + (i ? 1.5 : 1)}" cy="${y + 0.5}" r="${r * (i ? 0.5 : 0.5)}" fill="${PUPIL}" stroke="none"/>` + (i ? `<circle cx="${x + 2.5}" cy="${y - 0.8}" r="${r * 0.18}" fill="#fff" stroke="none"/>` : '')) =>
    eyes.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="${i ? 2.2 : 2}"/>` + pupil(x, y, r, i)).join('');
  switch (face) {
    case 'sleepy':
      return mouth + classic(EYES) + EYES.map(([x, y, r]) => lidSvg(x, y, r, 0.55, body)).join('') + `<path d="M-17 -25 h4.5 l-4.5 4.5 h4.5 M-24 -31 h3 l-3 3 h3" fill="none" stroke-width="1.6"/>`;
    case 'cyclops':
      return mouth + classic([[14, -9, 7.6]], (x, y, r) => `<circle cx="${x + 1.5}" cy="${y + 0.5}" r="${r * 0.55}" fill="${PUPIL}" stroke="none"/><circle cx="${x + 3}" cy="${y - 1.5}" r="${r * 0.18}" fill="#fff" stroke="none"/>`);
    case 'derp':
      return mouth + `<ellipse cx="27.5" cy="6" rx="2.4" ry="3.3" fill="#ff7a95" stroke-width="1.4"/>` +
        classic([[9.5, -10, 3.8], [17.5, -7.5, 7]], (x, y, r, i) => `<circle cx="${x + (i ? -r * 0.35 : r * 0.3)}" cy="${y + (i ? r * 0.35 : -r * 0.35)}" r="${r * 0.45}" fill="${PUPIL}" stroke="none"/>`);
    case 'grumpy':
      return mouth + classic(EYES) + EYES.map(([x, y, r]) => lidSvg(x, y, r, 0.3, body)).join('') +
        EYES.map(([x, y, r]) => `<path d="M${x - r * 1.1} ${y - r * 1.3} L${x + r * 1.1} ${y - r * 0.55}" stroke-width="3.2"/>`).join('');
    case 'sparkle': {
      const eyes: Eye[] = [[10, -9.5, 5.4], [17.5, -8, 7]];
      return mouth + classic(eyes, (x, y, r) => `<circle cx="${x + r * 0.15}" cy="${y + r * 0.1}" r="${r * 0.62}" fill="${PUPIL}" stroke="none"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.24}" fill="#fff" stroke="none"/><circle cx="${x - r * 0.1}" cy="${y + r * 0.35}" r="${r * 0.12}" fill="#fff" stroke="none"/>`) +
        [-0.9, -0.5, -0.1].map((a) => `<path d="M${17.5 + Math.sin(a) * 7} ${-8 - Math.cos(a) * 7} L${17.5 + Math.sin(a) * 10} ${-8 - Math.cos(a) * 10}" stroke-width="1.6"/>`).join('');
    }
    case 'shades':
      return mouth + `<path d="M-1 -11 L8 -11" stroke-width="2"/>` +
        EYES.map(([x, y, r]) => `<rect x="${x - r * 1.05}" y="${y - r * 0.75}" width="${r * 2.1}" height="${r * 1.5}" rx="${r * 0.6}" fill="${PUPIL}" stroke-width="1.8"/><path d="M${x - r * 0.5} ${y - r * 0.2} L${x - r * 0.1} ${y - r * 0.5}" stroke="#fff" stroke-width="1.3"/>`).join('') +
        `<path d="M14.6 -9.5 L11.2 -10" stroke="${PUPIL}" stroke-width="2"/>`;
    default:
      return mouth + classic(EYES, (_x, _y, _r, i) => (i ? `<circle cx="19" cy="-7.5" r="3" fill="${PUPIL}" stroke="none"/><circle cx="20" cy="-8.8" r="1.1" fill="#fff" stroke="none"/>` : `<circle cx="11" cy="-8.8" r="2.3" fill="${PUPIL}" stroke="none"/>`));
  }
}

/** A tardi in SVG wearing the given hat (in the team colour), skin and face. */
export function mascotSvg(teamColor = 0xe04848, hat = 'beanie', skinId = 'classic', face = 'classic'): string {
  const k = skinById(skinId);
  return `
<svg viewBox="-40 -40 80 60" xmlns="http://www.w3.org/2000/svg" aria-label="${t('Tardigrade mascot')}">
  <g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
    ${bodySvg(teamColor, k, [-22, -9, 3, 14])}
    ${faceSvg(face, k)}
  </g>
  ${hatSvg(hat, teamColor, 5, -15, 9)}
</svg>`;
}

/**
 * Own goal: what fills the screen, in the team's own hat, skin and face (so
 * the looks a player owns show up here too). The pose is a shop look
 * (render/faces.ts OOPS_POSES): the free one is "see no evil", our way, the
 * tardi covering its eyes with its two front legs.
 */
export function oopsSvg(teamColor = 0xe04848, hat = 'beanie', skinId = 'classic', pose = 'classic'): string {
  const k = skinById(skinId);
  const body = hex(k.body);
  // A raised leg: an outlined limb from the body up to a round paw, three claws on top.
  const leg = (x0: number, y0: number, x1: number, y1: number, r: number) =>
    `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` +
    `<ellipse cx="${x1}" cy="${y1}" rx="${r + 2}" ry="${r + 1}" fill="${body}" stroke="${INK}" stroke-width="2.4"/>` +
    `<path d="M${x0} ${y0} L${x1} ${y1 + r * 0.6}" stroke="${body}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M${x1 - r} ${y1 - r} l-0.8 -2.6 M${x1} ${y1 - r - 1} l0 -2.8 M${x1 + r} ${y1 - r} l0.8 -2.6" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  const blush = `<ellipse cx="21" cy="3.5" rx="4.2" ry="2.6" fill="#ff6f8a" opacity=".8" stroke="none"/>`;
  const mouth = (r = 1.4) => `<circle cx="26" cy="0" r="5" fill="${hex(k.mouth)}" stroke-width="2.2"/><circle cx="27" cy="0.6" r="${r}" fill="${INK}" stroke="none"/>`;
  const sweat = (x = -12, y = -22) => `<path d="M${x} ${y} q-2.8 4 0 5.6 q2.8 -1.6 0 -5.6z" fill="#7cc4ff" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const hatEl = hatSvg(hat, teamColor, 5, -15, 9);
  const open = (inner: string, after = '', box = '-34 -36 72 62') => `
<svg class="mv-oops" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">${inner}</g>
  ${after}
</svg>`;
  switch (pose) {
    case 'facepalm':
      // One paw on the forehead over the front eye, the other eye squeezed shut, and a sigh.
      return open(
        bodySvg(teamColor, k, [-22, -9, 3]) + blush + mouth() + squeezedSvg([EYES[0]]),
        hatEl + `<g fill="none">${leg(16, 10, 18, -10, 5)}</g>` + sweat() + `<path d="M31 6 q3 -2 6 0 q-3 2 -6 0" fill="none" stroke="${INK}" stroke-width="1.4"/>`,
      );
    case 'flag':
      // Eyes shut, holding up a little white flag.
      return open(
        bodySvg(teamColor, k, [-22, -9, 3]) + blush + mouth() + squeezedSvg(EYES),
        hatEl +
          `<path d="M25 10 L33 -31" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M33 -31 q6 3.5 12 0 q-2 7 0 14 q-6 3.5 -12 0 z" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
          `<g fill="none">${leg(14, 10, 25, 4, 4)}</g>` + sweat(),
        '-34 -36 82 62',
      );
    case 'leaf':
      // Hiding under a big leaf, eyes peeking out from under it.
      return open(
        bodySvg(teamColor, k, [-22, -9, 3, 14]) + mouth(1) +
          EYES.map(([x, y, r]) => `<circle cx="${x}" cy="${y + 1}" r="${r}" fill="#fff" stroke-width="2"/><circle cx="${x + r * 0.45}" cy="${y + 1.5}" r="${r * 0.35}" fill="${PUPIL}" stroke="none"/>`).join(''),
        hatEl +
          `<path d="M-33 -4 Q-14 -40 34 -14 Q8 -9 -33 -4 Z" fill="#5fbf3f" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
          `<path d="M-30 -5 Q2 -22 33 -14 M-14 -12 l-4 -8 M0 -15 l-2 -9 M14 -15 l1 -9" fill="none" stroke="#2e5a1c" stroke-width="1.4" stroke-linecap="round"/>` +
          `<path d="M34 -14 q4 -1 5 -5" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
      );
    case 'whistle':
      // Looking at the sky, whistling: nothing to see here.
      return open(
        bodySvg(teamColor, k, [-22, -9, 3, 14]) +
          `<circle cx="26" cy="0" r="3.6" fill="${hex(k.mouth)}" stroke-width="2.2"/><circle cx="27" cy="0" r="1.3" fill="${INK}" stroke="none"/>` +
          EYES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="2"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.45}" r="${r * 0.42}" fill="${PUPIL}" stroke="none"/>`).join('') +
          EYES.map(([x, y, r]) => lidSvg(x, y, r, 0.2, body)).join(''),
        hatEl +
          `<g fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><ellipse cx="31" cy="-8" rx="2" ry="1.5"/><path d="M33 -8 v-8 l3 1" fill="none"/><ellipse cx="25" cy="-24" rx="1.7" ry="1.3"/><path d="M26.7 -24 v-7" fill="none"/></g>`,
      );
    default:
      // See no evil: both front legs up over the eyes.
      return open(
        bodySvg(teamColor, k, [-22, -9]) + blush + mouth(),
        hatEl + `<g fill="none">${leg(5, 10, 9.5, -8.5, 4.4)}${leg(14, 10, 19, -7.5, 5)}</g>` + sweat() +
          `<path d="M28 -14 l4 -3 M30 -8 l5 -1 M25 -19 l2 -4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
      );
  }
}
