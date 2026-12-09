// Shop and team-editor pictures for aim styles, explosion effects, arenas,
// music and sound packs, drawn as SVG from the same colours the game uses
// (render/cosmetics.ts, render/arenas.ts, audio/).

import { aimStyle, crownShape, fxStyle, laurelLeaves, RAINBOW } from '../render/cosmetics';
import { arenaTheme } from '../render/arenas';
import { hex } from '../render/palette';
import { musicTrack } from '../audio/music';
import { soundPack } from '../audio/sfx';
import { mascotSvg } from './mascot';
import { EMOTES } from '../render/emotes';
import { hudThemeById } from './hudThemes';
import { t } from '../i18n/i18n';

const INK = '#2b1b24';
let uid = 0;

function heart(x: number, y: number, r: number, fill: string): string {
  return `<path d="M${x} ${y + r} C${x - r * 1.6} ${y - r * 0.2} ${x - r * 0.7} ${y - r * 1.4} ${x} ${y - r * 0.45} C${x + r * 0.7} ${y - r * 1.4} ${x + r * 1.6} ${y - r * 0.2} ${x} ${y + r} Z" fill="${fill}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
}

function star(x: number, y: number, r: number, fill: string, turn = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = turn + (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
}

/** A flat [x, y, ...] polygon as SVG points. */
const pts = (p: number[]): string => p.map((v) => v.toFixed(1)).join(' ');

function crown(x: number, y: number, r: number, fill: string): string {
  return `<polygon points="${pts(crownShape(x, y, r))}" fill="${fill}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`;
}

/** An aim style: the power bar charging up towards the marker. */
export function aimSvg(id: string, teamColor = 0xe04848): string {
  const st = aimStyle(id);
  const g = `aimg${++uid}`;
  const marker = st.marker === 'team' ? hex(teamColor) : st.marker === 'rainbow' ? `url(#${g}m)` : hex(st.marker);
  const stops =
    st.bar === 'heat'
      ? [['0', '#ffe14a'], ['1', '#e5332a']]
      : st.bar === 'rainbow'
        ? RAINBOW.map((c, i) => [`${i / (RAINBOW.length - 1)}`, hex(c)])
        : st.bar === 'stripes'
          ? Array.from({ length: 8 }, (_, i) => [[`${i / 8}`, i % 2 ? '#ffffff' : '#e04848'], [`${(i + 1) / 8}`, i % 2 ? '#ffffff' : '#e04848']]).flat()
          : [['0', hex(st.bar[0])], ['1', hex(st.bar[1])]];
  const defs = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>${
    st.marker === 'rainbow' ? `<linearGradient id="${g}m" x1="0" y1="0" x2="1" y2="1">${RAINBOW.map((c, i) => `<stop offset="${i / (RAINBOW.length - 1)}" stop-color="${hex(c)}"/>`).join('')}</linearGradient>` : ''
  }</defs>`;
  // Bar from bottom-left up towards the marker at (20, -10).
  const bar = `<polygon points="-30,16 8,-3 4,-11" transform="rotate(0)" fill="url(#${g})" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  // Laurels and crowns take more room round the marker, so it is drawn a little smaller.
  const rr = st.emblem ? 6 : 8;
  const k = rr / 8;
  const mx = st.emblem ? 20 : 22;
  const my = st.emblem ? -9 : -12;
  const parts: string[] = [];
  if (st.tail) for (let i = 0; i < 4; i++) parts.push(star(-24 + i * 7, 18 - i * 6 + (i % 2) * 4, 2.6, i % 2 ? '#ffffff' : st.sparkle ? hex(st.sparkle[i % st.sparkle.length]) : '#7fd3f7'));
  if (st.laser !== undefined) parts.push(`<line x1="-30" y1="16" x2="${mx}" y2="${my}" stroke="${hex(st.laser)}" stroke-width="5" opacity=".25"/><line x1="-30" y1="16" x2="${mx}" y2="${my}" stroke="${hex(st.laser)}" stroke-width="1.6"/>`);
  if (st.glow !== undefined) parts.push(`<circle cx="${mx}" cy="${my}" r="${15 * k}" fill="${hex(st.glow)}" opacity=".3"/>`);
  if (st.shape === 'heart') parts.push(heart(mx, my, 9, marker));
  else if (st.shape === 'star') parts.push(star(mx, my, 11, marker));
  else {
    parts.push(
      `<circle cx="${mx}" cy="${my}" r="${rr}" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="${mx}" cy="${my}" r="${rr}" fill="none" stroke="${marker}" stroke-width="2.5"/>` +
        `<path d="M${mx - 13 * k} ${my}h${7 * k}M${mx + 6 * k} ${my}h${7 * k}M${mx} ${my - 13 * k}v${7 * k}M${mx} ${my + 6 * k}v${7 * k}" stroke="${marker}" stroke-width="2.5" stroke-linecap="round"/>`,
    );
    if (st.emblem === 'laurel') for (const leaf of laurelLeaves(mx, my, rr)) parts.push(`<polygon points="${pts(leaf)}" fill="${marker}" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>`);
    if (st.emblem === 'crown') parts.push(crown(mx, my - rr * 2.1, rr * 0.95, marker));
  }
  if (st.sparkle) st.sparkle.slice(0, 3).forEach((c, i) => parts.push(star(mx + [-14, 13, 4][i], my + [-9, 6, -17][i], 3.2, hex(c), i)));
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs}${bar}${parts.join('')}</svg>`;
}

/** An explosion effect: the flash, its smoke and what it throws out. */
export function fxSvg(id: string): string {
  const st = fxStyle(id);
  const parts: string[] = [];
  const smoke = [
    [-14, 6, 10],
    [12, 8, 9],
    [-4, -10, 11],
    [14, -8, 8],
    [-18, -6, 7],
  ];
  // Rings of light go behind the smoke.
  st.rings?.forEach((c, i) => parts.push(`<circle cx="0" cy="0" r="${22 + i * 8}" fill="none" stroke="${hex(c)}" stroke-width="${2.6 - i * 0.8}" opacity=".9"/>`));
  smoke.forEach(([x, y, r], i) => parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${hex(st.smoke[i % st.smoke.length])}" opacity=".85"/>`));
  parts.push(`<circle cx="0" cy="0" r="14" fill="#ffb13b" opacity=".8"/><circle cx="0" cy="0" r="9" fill="${hex(st.flash)}"/>`);
  const bits = [
    [-26, -16],
    [24, -18],
    [-30, 10],
    [28, 12],
    [0, -24],
    [-12, 20],
    [14, 22],
  ];
  bits.forEach(([x, y], i) => {
    // Two kinds of extra take turns.
    const extra = i % 2 === 1 && st.also ? st.also : st.extra;
    const colors = extra?.colors ?? st.debris ?? [0x9c6438];
    const c = hex(colors[(st.also ? i >> 1 : i) % colors.length]);
    switch (extra?.kind) {
      case 'heart':
        parts.push(heart(x, y, 5, c));
        break;
      case 'star':
        parts.push(star(x, y, 5.5, c, i));
        break;
      case 'crown':
        parts.push(crown(x, y + 1, 5.5, c));
        break;
      case 'coin':
        parts.push(`<ellipse cx="${x}" cy="${y}" rx="${3 + (i % 3)}" ry="5" fill="${c}" stroke="${INK}" stroke-width="1.4"/>`);
        break;
      case 'snow':
        parts.push(`<circle cx="${x}" cy="${y}" r="3" fill="${c}" stroke="#a6d4ef" stroke-width="1"/>`);
        break;
      case 'confetti':
        parts.push(`<rect x="${x - 3}" y="${y - 2}" width="6" height="4" fill="${c}" transform="rotate(${i * 37} ${x} ${y})"/>`);
        break;
      default:
        parts.push(`<circle cx="${x}" cy="${y}" r="3" fill="${c}" stroke="${INK}" stroke-width="1"/>`);
    }
  });
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join('')}</svg>`;
}

/** An arena theme: a little landscape in its colours. */
export function arenaSvg(id: string): string {
  const t = arenaTheme(id);
  const g = `arena${++uid}`;
  const parts: string[] = [];
  parts.push(`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.skyTop}"/><stop offset="1" stop-color="${t.skyBottom}"/></linearGradient></defs>`);
  parts.push(`<rect x="-40" y="-30" width="80" height="60" fill="url(#${g})"/>`);
  if (t.stars) [[-30, -22], [-12, -25], [8, -20], [26, -24], [-22, -12], [18, -10], [34, -16]].forEach(([x, y], i) => parts.push(`<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff"/>`));
  if (t.drift) [[-28, -18], [-8, -10], [14, -22], [30, -6], [-18, 0], [4, 2]].forEach(([x, y]) => parts.push(`<circle cx="${x}" cy="${y}" r="1.4" fill="${hex(t.drift!.color)}"/>`));
  const sc = t.scenery;
  if (sc) {
    // A low sun, and a firework bursting in the sky.
    parts.push(`<circle cx="18" cy="-2" r="11" fill="${hex(sc.sun)}" opacity=".95"/>`);
    const fw = sc.fireworks;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      parts.push(`<circle cx="${(-18 + Math.cos(a) * 9).toFixed(1)}" cy="${(-17 + Math.sin(a) * 9).toFixed(1)}" r="1.5" fill="${hex(fw[i % 2 ? 3 : 0])}"/><circle cx="${(-18 + Math.cos(a) * 5.5).toFixed(1)}" cy="${(-17 + Math.sin(a) * 5.5).toFixed(1)}" r="1" fill="${hex(fw[1])}"/>`);
    }
    parts.push(`<circle cx="30" cy="-22" r="1.4" fill="${hex(fw[2])}"/><circle cx="-34" cy="-6" r="1.2" fill="${hex(fw[4])}"/>`);
  }
  parts.push(`<path d="M-40 6 Q-24 -12 -8 2 T26 -4 T40 4 V30 H-40 Z" fill="${hex(t.hillFar)}"/>`);
  parts.push(`<path d="M-40 12 Q-20 0 0 10 T40 8 V30 H-40 Z" fill="${hex(t.hillNear)}"/>`);
  if (sc) {
    // Banners on poles along the near hills, and bunting between them.
    parts.push(`<path d="M-30 -2 Q-4 12 22 -2" fill="none" stroke="${INK}" stroke-width="1"/>`);
    for (let i = 0; i < 6; i++) {
      const f = (i + 0.5) / 6;
      const px = -30 + 52 * f;
      const py = -2 + 14 * 2 * f * (1 - f) * 1.0;
      parts.push(`<polygon points="${px - 2.4},${py} ${px + 2.4},${py} ${px},${py + 5}" fill="${hex(sc.flags[i % sc.flags.length])}" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/>`);
    }
    for (const x of [-30, 22]) {
      parts.push(`<rect x="${x - 0.8}" y="-6" width="1.6" height="20" fill="#e0a920" stroke="${INK}" stroke-width=".8"/><circle cx="${x}" cy="-6.5" r="1.6" fill="#ffd84a" stroke="${INK}" stroke-width=".7"/>`);
      parts.push(`<polygon points="${x + 1.5},-3 ${x + 11},-3 ${x + 11},10 ${x + 6.3},7 ${x + 1.5},10" fill="${hex(sc.flags[x < 0 ? 0 : 2])}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>${star(x + 6.3, 3, 2.6, '#ffd84a')}`);
    }
  }
  // An island of ground with its top band, then the sea.
  parts.push(`<path d="M-30 30 L-26 14 Q-12 6 4 12 Q18 6 28 16 L32 30 Z" fill="${hex(t.soil[1])}" stroke="${hex(t.soil[0])}" stroke-width="2"/>`);
  parts.push(`<path d="M-26 14 Q-12 6 4 12 Q18 6 28 16 L27 19 Q18 10 4 15 Q-12 9 -25.5 17 Z" fill="${hex(t.grass[1])}" stroke="${hex(t.grass[0])}" stroke-width="1.2"/>`);
  [[-14, 22], [6, 24], [18, 21]].forEach(([x, y]) => parts.push(`<circle cx="${x}" cy="${y}" r="2" fill="${hex(t.soil[3])}"/>`));
  parts.push(`<rect x="-40" y="24" width="80" height="6" fill="${hex(t.water)}" opacity=".9"/>`);
  parts.push(`<path d="M-40 24 q5 -2 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0" fill="none" stroke="${hex(t.waterLight)}" stroke-width="1.4"/>`);
  return `<svg viewBox="-40 -30 80 60" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join('')}</svg>`;
}

/** A match music track: a record in its colours, with notes floating off it. */
export function musicSvg(id: string): string {
  const [a, b] = musicTrack(id).colors;
  const g = `music${++uid}`;
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="${g}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`
    + `<circle cx="-6" cy="2" r="24" fill="#22252b" stroke="${INK}" stroke-width="2"/>`
    + `<circle cx="-6" cy="2" r="18" fill="none" stroke="#3a3f48" stroke-width="1"/><circle cx="-6" cy="2" r="13" fill="none" stroke="#3a3f48" stroke-width="1"/>`
    + `<circle cx="-6" cy="2" r="9" fill="url(#${g})" stroke="${INK}" stroke-width="1.2"/><circle cx="-6" cy="2" r="1.6" fill="${INK}"/>`
    + `<g fill="${a}" stroke="${INK}" stroke-width="1.2"><ellipse cx="22" cy="-6" rx="4" ry="3"/><path d="M25.5 -6 V-22 l7 3" fill="none" stroke="${INK}" stroke-width="2"/>`
    + `<ellipse cx="30" cy="12" rx="3.4" ry="2.6"/><path d="M33 12 V0" fill="none" stroke="${INK}" stroke-width="1.8"/></g></svg>`;
}

/** A sound pack: a speaker in its colours, with sound waves. */
export function soundSvg(id: string): string {
  const [a, b] = soundPack(id).colors;
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<path d="M-26 -8 H-14 L0 -20 V20 L-14 8 H-26 Z" fill="${a}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
    + `<rect x="-26" y="-8" width="12" height="16" fill="${b}" stroke="${INK}" stroke-width="2"/>`
    + `<g fill="none" stroke="${b}" stroke-width="3.5" stroke-linecap="round"><path d="M8 -9 Q13 0 8 9"/><path d="M15 -16 Q24 0 15 16"/><path d="M22 -23 Q35 0 22 23"/></g></svg>`;
}

/** A victory dance: the tardi mid-move, with motion marks for how it moves. */
export function danceSvg(id: string, teamColor = 0xe04848, hat = 'beanie', skin = 'classic'): string {
  const pose: Record<string, string> = {
    classic: 'translate(0 -6)',
    wiggle: 'rotate(-12)',
    spin: 'scale(-1 1)',
    flip: 'rotate(-150)',
    moonwalk: 'translate(6 0) scale(-1 1)',
    floss: 'rotate(14)',
    helicopter: 'translate(0 -10) rotate(30)',
    worm: 'scale(1.1 .8)',
    hatch: 'scale(1.1 .8)',
    bow: 'rotate(30)',
  };
  const marks: Record<string, string> = {
    classic: '<path d="M-14 26 h28" stroke-dasharray="4 4"/>',
    wiggle: '<path d="M-34 -6 q-4 6 0 12 M34 -6 q4 6 0 12"/>',
    spin: '<path d="M-30 -20 A32 14 0 1 0 30 -20"/><path d="M30 -20 l-6 -2 m6 2 l-1 6"/>',
    flip: '<path d="M-26 22 A28 28 0 1 1 26 22"/><path d="M26 22 l2 -7 m-2 7 l-7 -2"/>',
    moonwalk: '<path d="M18 20 h18 M22 14 h14"/>',
    floss: '<path d="M-36 -10 l8 8 l-8 8 M36 -10 l-8 8 l8 8"/>',
    helicopter: '<path d="M-24 -26 h48 M-18 -32 h36"/>',
    worm: '<path d="M-34 22 q8 -10 16 0 t16 0 t16 0 t16 0"/>',
    hatch: '<path d="M-30 -16 l4 6 l4 -6 l4 6 M30 -16 l-4 6 l-4 -6 l-4 6"/>',
    bow: '<path d="M-6 -28 A24 24 0 0 1 26 -6"/><path d="M26 -6 l-1 -7 m1 7 l-7 0"/>',
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<g class="mv-marks" fill="none" stroke="${hex(teamColor)}" stroke-width="2.5" stroke-linecap="round">${marks[id] ?? marks.classic}</g>`
    + `<g transform="${pose[id] ?? pose.classic}"><g class="mv mv-d-${pose[id] ? id : 'classic'}">${mascotSvg(teamColor, hat, skin).replace('<svg ', '<svg x="-26" y="-20" width="52" height="40" ')}</g></g></svg>`;
}

/** A gravestone, as left where a tardigrade popped. */
export function graveSvg(id: string, teamColor = 0xe04848): string {
  const c = hex(teamColor);
  const ground = `<path d="M-34 22 Q0 14 34 22 V30 H-34 Z" fill="#6fbf8a" stroke="${INK}" stroke-width="2"/>`;
  const art: Record<string, string> = {
    classic: `<ellipse cx="0" cy="14" rx="16" ry="9" fill="#f6c9ab" opacity=".7" stroke="${INK}" stroke-width="2"/><path d="M-8 10 l5 5 m0 -5 l-5 5 M3 10 l5 5 m0 -5 l-5 5" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="2" r="4" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`,
    stone: `<path d="M-14 20 V-6 Q-14 -20 0 -20 Q14 -20 14 -6 V20 Z" fill="#a9b3bf" stroke="${INK}" stroke-width="2.5"/><text x="0" y="0" font-size="10" font-weight="900" text-anchor="middle" fill="${INK}">RIP</text><rect x="-8" y="6" width="16" height="4" rx="2" fill="${c}"/>`,
    cross: `<path d="M-2 20 V-20 M-12 -8 H10" stroke="#8f5f2e" stroke-width="6" stroke-linecap="round"/><path d="M-2 20 V-20 M-12 -8 H10" stroke="${INK}" stroke-width="1.2" fill="none"/><circle cx="-2" cy="-8" r="3" fill="${c}"/>`,
    flowers: `<path d="M-12 20 L-9 4 H9 L12 20 Z" fill="#c8693a" stroke="${INK}" stroke-width="2"/><path d="M0 4 V-10 M-6 4 Q-8 -4 -10 -8 M6 4 Q8 -4 10 -8" stroke="#3a8a28" stroke-width="2" fill="none"/>${[[-10, -10], [0, -14], [10, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="1.8" fill="#ffd84a"/>`).join('')}`,
    ghost: `<path d="M-12 14 V-6 Q-12 -20 0 -20 Q12 -20 12 -6 V14 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 Z" fill="#f4f6fb" stroke="${INK}" stroke-width="2"/><circle cx="-4" cy="-6" r="2" fill="${INK}"/><circle cx="4" cy="-6" r="2" fill="${INK}"/><ellipse cx="0" cy="18" rx="10" ry="2" fill="${c}" opacity=".5"/>`,
    trophy: `<path d="M-10 -18 H10 V-6 Q10 6 0 6 Q-10 6 -10 -6 Z" fill="#ffd84a" stroke="${INK}" stroke-width="2"/><path d="M-10 -14 Q-18 -14 -16 -6 Q-14 0 -9 0 M10 -14 Q18 -14 16 -6 Q14 0 9 0" fill="none" stroke="${INK}" stroke-width="2"/><rect x="-3" y="6" width="6" height="8" fill="#e0a920" stroke="${INK}" stroke-width="1.5"/><rect x="-10" y="14" width="20" height="6" rx="1" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`,
    rocket: `<path d="M0 -24 Q10 -12 8 10 H-8 Q-10 -12 0 -24 Z" fill="#e8ecf2" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="-8" r="4" fill="${c}" stroke="${INK}" stroke-width="1.5"/><path d="M-8 4 L-14 16 L-7 12 M8 4 L14 16 L7 12" fill="${c}" stroke="${INK}" stroke-width="1.5"/><path d="M-4 12 Q0 22 4 12" fill="#ffb02e" stroke="${INK}" stroke-width="1.2"/>`,
    crystal: `<path d="M0 -24 L10 -4 L6 20 H-6 L-10 -4 Z" fill="#bff3ff" stroke="${INK}" stroke-width="2"/><path d="M0 -24 L-3 20 M0 -24 L3 20 M-10 -4 H10" stroke="#6ab0d8" stroke-width="1.2"/><circle cx="0" cy="-4" r="3" fill="${c}" opacity=".8"/>`,
    egg: `<ellipse cx="0" cy="2" rx="13" ry="18" fill="#fff6e0" stroke="${INK}" stroke-width="2.5"/><path d="M-12 -2 L-6 3 L-1 -3 L4 3 L8 -2 L12 1" fill="none" stroke="${INK}" stroke-width="2"/><rect x="-8" y="12" width="16" height="4" rx="2" fill="${c}"/>`,
    champion: `<rect x="-17" y="12" width="34" height="8" rx="2" fill="#d9d2c4" stroke="${INK}" stroke-width="2.2"/><rect x="-13" y="5" width="26" height="8" rx="2" fill="#e6dfd0" stroke="${INK}" stroke-width="2.2"/><rect x="-9" y="-9" width="18" height="15" rx="2" fill="#f6f0e2" stroke="${INK}" stroke-width="2.2"/><rect x="-9" y="-2" width="18" height="5" fill="${c}" stroke="${INK}" stroke-width="1.5"/><circle cx="0" cy="0.5" r="2.4" fill="#ffd84a" stroke="${INK}" stroke-width="1.2"/><rect x="-12" y="-13" width="24" height="5" rx="1.5" fill="#ffd84a" stroke="${INK}" stroke-width="2"/><ellipse cx="0" cy="-15.5" rx="9" ry="3.2" fill="#8f5bd6" stroke="${INK}" stroke-width="1.8"/><polygon points="-8,-15 -8,-26 -4,-21 0,-28 4,-21 8,-26 8,-15" fill="#ffd84a" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="-18.5" r="1.9" fill="#e04848" stroke="${INK}" stroke-width="1"/>${[[-14, -24, 4], [14, -19, 3]].map(([x, y, r]) => `<polygon points="${x},${y - r} ${x + r * 0.3},${y - r * 0.3} ${x + r},${y} ${x + r * 0.3},${y + r * 0.3} ${x},${y + r} ${x - r * 0.3},${y + r * 0.3} ${x - r},${y} ${x - r * 0.3},${y - r * 0.3}" fill="#fff" stroke="${INK}" stroke-width="1"/>`).join('')}`,
    founder: `<path d="M0 -8 V-20" stroke="#3a8a28" stroke-width="2.5"/><ellipse cx="-5" cy="-20" rx="5" ry="3" fill="#5aa83a" stroke="${INK}" stroke-width="1.5"/><ellipse cx="5" cy="-23" rx="5" ry="3" fill="#5aa83a" stroke="${INK}" stroke-width="1.5"/><rect x="-14" y="-8" width="28" height="28" rx="4" fill="#ffd84a" stroke="${INK}" stroke-width="2.5"/><text x="0" y="5" font-size="7" font-weight="900" text-anchor="middle" fill="${INK}">FOUNDER</text><rect x="-8" y="12" width="16" height="4" rx="2" fill="${c}"/>`,
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${ground}<g stroke-linejoin="round">${art[id] ?? art.classic}</g></svg>`;
}

/** Spots for falling bits in the pictures below (fixed, so a picture never changes). */
const SPOTS: [number, number, number][] = [
  [-32, -22, 20], [-18, -12, -35], [-4, -24, 50], [12, -16, -15], [28, -24, 30],
  [-26, 2, 70], [-8, 0, -60], [24, -2, 10], [34, 8, -40], [-36, 12, 25], [6, -4, 80],
];

/** Victory confetti (render/finales.ts PARTIES): your tardi cheering under it. */
export function partySvg(id: string, teamColor = 0xe04848, hat = 'beanie', skin = 'classic', face = 'classic'): string {
  const c = hex(teamColor);
  const bit = (x: number, y: number, turn: number, i: number): string => {
    switch (id) {
      case 'bubbles':
        return `<circle cx="${x}" cy="${y + 6}" r="${3 + (i % 3)}" fill="#e6f6ff" fill-opacity=".5" stroke="#7cc4ff" stroke-width="1.4"/><circle cx="${x - 1}" cy="${y + 5}" r="1" fill="#fff"/>`;
      case 'leaves':
        return `<path d="M${x - 4} ${y} Q${x} ${y - 6} ${x + 4} ${y} Q${x} ${y + 6} ${x - 4} ${y} Z" fill="${['#5fbf3f', '#3e9a2c', '#8fd65a'][i % 3]}" stroke="${INK}" stroke-width="1" transform="rotate(${turn} ${x} ${y})"/>`;
      case 'stars':
        return star(x, y, 3.6, ['#ffd84a', '#fff3a0', '#ffb52e'][i % 3], turn / 60);
      case 'hearts':
        return heart(x, y, 3.2, ['#ff5a7a', '#ff8fb0', c][i % 3]);
      case 'ribbons':
        return `<path d="M${x} ${y - 7} q4 3 0 7 q-4 3 0 7" fill="none" stroke="${hex(RAINBOW[i % RAINBOW.length])}" stroke-width="2.4" stroke-linecap="round"/>`;
      case 'tardis':
        return i % 2 ? '' : mascotSvg(teamColor, hat, skin, face).replace('<svg ', `<svg x="${x - 8}" y="${y - 6}" width="16" height="12" `);
      default:
        return `<rect x="${x - 1.6}" y="${y - 2.6}" width="3.2" height="5.2" fill="${[c, '#ffd84a', '#7cc4ff', '#ff7ac0'][i % 4]}" transform="rotate(${turn} ${x} ${y})"/>`;
    }
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<g transform="translate(0 14)"><g class="mv mv-cheer">${mascotSvg(teamColor, hat, skin, face).replace('<svg ', '<svg x="-18" y="-16" width="36" height="27" ')}</g></g>`
    + SPOTS.map(([x, y, turn], i) => `<g class="mv mv-fall" style="--i:${i}">${bit(x, y, turn, i)}</g>`).join('')
    + `</svg>`;
}

/** A last pop (render/finales.ts POPS): the burst a knocked-out tardi goes in, with its word. */
export function popSvg(id: string, teamColor = 0xe04848): string {
  const c = hex(teamColor);
  const around = (n: number, r: number, f: (x: number, y: number, i: number) => string) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + 0.3;
      return f(Math.cos(a) * r, Math.sin(a) * r * 0.8 + 4, i);
    }).join('');
  const word = (w: string) => `<text x="0" y="-16" font-size="12" font-weight="900" text-anchor="middle" fill="#fff" stroke="${INK}" stroke-width="3" paint-order="stroke">${w}</text>`;
  const art: Record<string, string> = {
    classic: `<circle cx="0" cy="4" r="11" fill="#ffb13b" opacity=".85"/><circle cx="0" cy="4" r="6" fill="#fff3c4"/>` + around(8, 20, (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" stroke="${INK}" stroke-width="1"/>`) + word(t('POP!')),
    bubbles: around(9, 18, (x, y, i) => `<circle cx="${x}" cy="${y - 4}" r="${3 + (i % 3)}" fill="#e6f6ff" fill-opacity=".5" stroke="#7cc4ff" stroke-width="1.6"/>`) + `<circle cx="0" cy="4" r="8" fill="#e6f6ff" fill-opacity=".5" stroke="#7cc4ff" stroke-width="2"/>` + word(t('BLOOP!')),
    flower: around(10, 18, (x, y, i) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="${['#ff9ec7', '#ffd84a', '#ffffff', '#ff7ac0'][i % 4]}" stroke="${INK}" stroke-width="1" transform="rotate(${i * 36} ${x} ${y})"/>`) + `<circle cx="0" cy="4" r="4" fill="#ffd84a" stroke="${INK}" stroke-width="1.2"/>` + word(t('POP!')),
    ghost: `<path d="M-10 18 V2 Q-10 -10 0 -10 Q10 -10 10 2 V18 l-3.4 -3.4 l-3.3 3.4 l-3.3 -3.4 l-3.3 3.4 l-3.3 -3.4 Z" fill="#f4f6fb" stroke="${INK}" stroke-width="2"/><circle cx="-3.5" cy="1" r="1.8" fill="${INK}"/><circle cx="3.5" cy="1" r="1.8" fill="${INK}"/><ellipse cx="0" cy="7" rx="1.8" ry="2.4" fill="${INK}"/>` + word(t('BOO!')),
    stars: around(6, 18, (x, y, i) => star(x, y - 2, 4.4, i % 2 ? '#fff3a0' : '#ffd84a', i)) + word(t('KO!')),
    rainbow: `<circle cx="0" cy="4" r="9" fill="#fff3c4"/>` + around(12, 20, (x, y, i) => `<circle cx="${x}" cy="${y}" r="2.8" fill="${hex(RAINBOW[i % RAINBOW.length])}" stroke="${INK}" stroke-width="1"/>`) + word(t('POP!')),
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g class="mv mv-pop">${art[id] ?? art.classic}</g></svg>`;
}

/** A parachute (render/gear.ts CHUTES) with your tardi hanging under it, in game units round the tardi (like drawChute). */
export function chuteSvg(id: string, teamColor = 0xe04848, hat = 'beanie', skin = 'classic', face = 'classic'): string {
  const c = hex(teamColor);
  const strings = `<path d="M-8 -6 L-15 -26 M8 -6 L15 -26 M0 -8 L0 -28" stroke="${INK}" stroke-width="1" opacity=".7"/>`;
  const art: Record<string, string> = {
    classic: strings + `<path d="M-24 -26 Q0 -52 24 -26 Q0 -34 -24 -26 Z" fill="#6fcf4a" stroke="${INK}" stroke-width="1.6"/><path d="M-20 -28 Q0 -38 20 -28" fill="none" stroke="#2e5a1c"/>`,
    umbrella: `<path d="M0 -4 V-44 M0 -4 a2.5 2.5 0 0 1 -5 0" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M-26 -30 Q0 -60 26 -30 Q19.5 -35 13 -30 Q6.5 -35 0 -30 Q-6.5 -35 -13 -30 Q-19.5 -35 -26 -30 Z" fill="${c}" stroke="${INK}" stroke-width="1.6"/><path d="M0 -45 L-13 -30 M0 -45 L0 -30 M0 -45 L13 -30" stroke="${INK}" opacity=".45"/>`,
    dandelion: `<path d="M0 -6 Q2 -20 0 -32" fill="none" stroke="#5aa83a" stroke-width="1.6"/>` +
      Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI + (i / 12) * Math.PI;
        const [x, y] = [(Math.cos(a) * 18).toFixed(1), (-34 + Math.sin(a) * 16).toFixed(1)];
        return `<path d="M0 -34 L${x} ${y}" stroke="#cfd6dc" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="2.4" fill="#fff" stroke="#b8c2cc" stroke-width=".6"/>`;
      }).join('') + `<circle cx="0" cy="-34" r="2.2" fill="#c9a36a" stroke="${INK}" stroke-width=".8"/>`,
    balloons: ([[-11, -36, c], [0, -46, '#ffd84a'], [11, -36, '#7cc4ff']] as const)
      .map(([x, y, f]) => `<path d="M0 -6 Q${x * 0.4} -18 ${x} ${y + 9}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".7"/><ellipse cx="${x}" cy="${y}" rx="7.5" ry="9" fill="${f}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="${x - 2.6}" cy="${y - 3.2}" rx="1.6" ry="2.6" fill="#fff" opacity=".7"/>`).join(''),
    mushroom: strings + `<path d="M-26 -27 Q-24 -54 0 -54 Q24 -54 26 -27 Q0 -32 -26 -27 Z" fill="#e04848" stroke="${INK}" stroke-width="1.6"/>` +
      [[-13, -38, 3.6], [0, -46, 4.2], [13, -38, 3.6], [-4, -33, 2.4], [8, -31, 2.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6e8"/>`).join(''),
    jellyfish: [-14, -6, 2, 10].map((x0) => `<path d="M${x0 + 2} -28 ${[-24, -20, -16, -12, -8].map((y) => `L${(x0 * 0.5 + 2 + Math.sin(y * 0.6 + x0) * 2.4).toFixed(1)} ${y}`).join(' ')}" fill="none" stroke="#d76fb4" stroke-width="1.3"/>`).join('') +
      `<path d="M-22 -27 Q-22 -52 0 -52 Q22 -52 22 -27 Q16.5 -23 11 -27 Q5.5 -23 0 -27 Q-5.5 -23 -11 -27 Q-16.5 -23 -22 -27 Z" fill="#f6a8d8" fill-opacity=".85" stroke="${INK}" stroke-width="1.6"/><circle cx="-5" cy="-34" r="1.3" fill="${INK}"/><circle cx="5" cy="-34" r="1.3" fill="${INK}"/><path d="M-2 -31 Q0 -29.5 2 -31" fill="none" stroke="${INK}" stroke-width=".9"/>`,
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<g class="mv mv-float"><g transform="translate(0 22) scale(0.9)" stroke-linejoin="round" stroke-linecap="round">${art[id] ?? art.classic}</g>`
    + mascotSvg(teamColor, hat, skin, face).replace('<svg ', '<svg x="-15" y="10" width="30" height="22" ')
    + `</g></svg>`;
}

/** A rope (render/gear.ts ROPES): your tardi swinging on it from a rock. */
export function ropeSvg(id: string, teamColor = 0xe04848, hat = 'beanie', skin = 'classic', face = 'classic'): string {
  const [x0, y0, x1, y1] = [-30, -24, 10, 12];
  const len = Math.hypot(x1 - x0, y1 - y0);
  const [dx, dy] = [(x1 - x0) / len, (y1 - y0) / len];
  const along = (step: number, f: (x: number, y: number, i: number) => string) =>
    Array.from({ length: Math.floor(len / step) }, (_, i) => f(x0 + dx * step * i, y0 + dy * step * i, i)).join('');
  const line = (w: number, colour: string, extra = '') => `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${colour}" stroke-width="${w}" ${extra}/>`;
  const piece = (step: number, colours: readonly string[], w: number) =>
    along(step, (x, y, i) => `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(dx * step).toFixed(1)} ${(dy * step).toFixed(1)}" stroke="${colours[i % colours.length]}" stroke-width="${w}"/>`);
  const art: Record<string, string> = {
    classic: line(4, INK) + line(2, '#f4f1ff'),
    slime: line(7, '#8dff6a', 'opacity=".35"') + line(4, INK) + line(2.4, '#8dff6a'),
    vine: line(4.4, INK) + line(2.6, '#4f9a2e') + along(11, (x, y, i) => {
      const s = i % 2 ? 1 : -1;
      const [nx, ny] = [-dy * s, dx * s];
      return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(nx * 6 + dx * 2).toFixed(1)} ${(ny * 6 + dy * 2).toFixed(1)} ${(nx * 7 + dx * 6).toFixed(1)} ${(ny * 7 + dy * 6).toFixed(1)} q${(-nx * 5).toFixed(1)} ${(-ny * 5).toFixed(1)} ${(-nx * 7 - dx * 6).toFixed(1)} ${(-ny * 7 - dy * 6).toFixed(1)}z" fill="#6fcf4a" stroke="${INK}" stroke-width=".8"/>`;
    }),
    liquorice: line(4.6, INK) + piece(4, ['#d8323c', '#2b1b24'], 3),
    rainbow: line(4.4, INK) + piece(6, RAINBOW.map(hex), 2.8),
    gold: line(1.6, '#9c7a1e') + along(4, (x, y, i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 2.1 : 2.7}" fill="${i % 2 ? '#ffd84a' : '#e0b23a'}" stroke="${INK}" stroke-width=".8"/>`),
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<path d="M-40 -30 H-16 Q-20 -22 -30 -20 Q-38 -20 -40 -24 Z" fill="#8a7a6a" stroke="${INK}" stroke-width="1.6"/>`
    + `<g class="mv mv-swing"><g stroke-linecap="round">${art[id] ?? art.classic}</g>`
    + `<g transform="rotate(-25 14 16)">${mascotSvg(teamColor, hat, skin, face).replace('<svg ', '<svg x="-2" y="6" width="32" height="24" ')}</g></g>`
    + `<circle cx="${x0}" cy="${y0}" r="2.6" fill="#f4f1ff" stroke="${INK}" stroke-width="1.2"/>`
    + `</svg>`;
}

/** A shot arcing across in the shot trail look (render/gear.ts TRAILS; drawn in render/renderer.ts trailBead). */
export function trailSvg(id: string, teamColor = 0xe04848): string {
  const c = hex(teamColor);
  const pts = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    return [-32 + 60 * u, 18 - 52 * u + 40 * u * u, u] as const;
  });
  const bead = (x: number, y: number, k: number, i: number): string => {
    const f = (n: number) => n.toFixed(1);
    switch (id) {
      case 'bubbles': {
        const r = 2.5 + 3.5 * k + (i % 3) * 0.8;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="1.4"/><circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.35)}" r="${f(r * 0.25)}" fill="#fff"/>`;
      }
      case 'sparkles': {
        const r = 3 + 4 * k;
        const q = r * 0.38;
        return `<path d="M${f(x)} ${f(y - r)} L${f(x + q)} ${f(y - q)} L${f(x + r)} ${f(y)} L${f(x + q)} ${f(y + q)} L${f(x)} ${f(y + r)} L${f(x - q)} ${f(y + q)} L${f(x - r)} ${f(y)} L${f(x - q)} ${f(y - q)}Z" fill="${i % 2 ? '#fff' : c}" stroke="${INK}" stroke-width="1"/>`;
      }
      case 'hearts': {
        const r = 2.4 + 2.6 * k;
        return `<path d="M${f(x)} ${f(y + r * 1.1)} C${f(x - r * 1.9)} ${f(y - r * 0.2)} ${f(x - r * 0.9)} ${f(y - r * 1.6)} ${f(x)} ${f(y - r * 0.55)} C${f(x + r * 0.9)} ${f(y - r * 1.6)} ${f(x + r * 1.9)} ${f(y - r * 0.2)} ${f(x)} ${f(y + r * 1.1)}Z" fill="${i % 2 ? '#ff6f9c' : c}" stroke="${INK}" stroke-width="1.2"/>`;
      }
      case 'notes': {
        const r = 2 + 1.6 * k;
        return `<path d="M${f(x + r * 0.9)} ${f(y)} V${f(y - r * 3.2)} L${f(x + r * 2.2)} ${f(y - r * 2.4)}" fill="none" stroke="${INK}" stroke-width="1.6"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 1.15)}" ry="${f(r * 0.85)}" fill="${i % 2 ? c : '#fff'}" stroke="${INK}" stroke-width="1.2"/>`;
      }
      case 'rainbow':
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + 3 * k)}" fill="${hex(RAINBOW[i % RAINBOW.length])}" stroke="${INK}" stroke-width="1.2"/>`;
      case 'comet': {
        const r = 1.5 + 6 * k * k;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.8)}" fill="#ff6a1e" fill-opacity=".3"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ffb02e"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.5)}" fill="#fff3b0"/>`;
      }
      default: {
        const r = 2 + 3 * k;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" stroke="${INK}" stroke-width="1.3"/>`;
      }
    }
  };
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<path d="M-40 30 Q-34 20 -26 26 T-12 24 V30Z" fill="#8a7a6a" stroke="${INK}" stroke-width="1.4"/>`
    + pts.map(([x, y, k], i) => `<g class="mv mv-bead" style="--i:${i}">${bead(x, y, 0.3 + 0.7 * k, i)}</g>`).join('')
    + `<circle cx="31" cy="4" r="4.2" fill="#3a3036" stroke="${INK}" stroke-width="1.4"/>`
    + `</svg>`;
}

/** A name in the name tag look (render/gear.ts TAGS; drawn in render/tardiView.ts drawTag). */
export function tagSvg(id: string, teamColor = 0xe04848, hat = 'beanie', skin = 'classic', face = 'classic'): string {
  const c = hex(teamColor);
  const [x0, x1, y0, y1] = [-30, 30, -27, -11];
  const m = (y0 + y1) / 2;
  const plates: Record<string, string> = {
    bubble: `<rect x="${x0}" y="${y0}" width="60" height="16" rx="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><path d="M-4 ${y1 - 0.6} L0 ${y1 + 5} L4 ${y1 - 0.6}" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-3.4 ${y1 - 0.9} H3.4" stroke="#fff" stroke-width="1.6"/>`,
    wood: `<rect x="${x0}" y="${y0}" width="60" height="16" fill="#a8703c" stroke="#4a2a14" stroke-width="1.6"/><path d="M${x0 + 3} ${y0 + 5} H${x1 - 3} M${x0 + 3} ${y0 + 11} H${x1 - 3}" stroke="#7a4a22" stroke-width=".8"/><circle cx="${x0 + 2.6}" cy="${m}" r="1.1" fill="#3a3036"/><circle cx="${x1 - 2.6}" cy="${m}" r="1.1" fill="#3a3036"/>`,
    ribbon: `<path d="M${x0 - 7} ${y0 + 2} H${x0 + 2} V${y1 + 2} H${x0 - 7} L${x0 - 4} ${m + 2}Z M${x1 + 7} ${y0 + 2} H${x1 - 2} V${y1 + 2} H${x1 + 7} L${x1 + 4} ${m + 2}Z" fill="${c}" stroke="${INK}" stroke-width="1.4"/><path d="M${x0 - 7} ${y0 + 2} H${x0 + 2} V${y1 + 2} H${x0 - 7} L${x0 - 4} ${m + 2}Z M${x1 + 7} ${y0 + 2} H${x1 - 2} V${y1 + 2} H${x1 + 7} L${x1 + 4} ${m + 2}Z" fill="#000" fill-opacity=".3"/><rect x="${x0}" y="${y0}" width="60" height="16" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`,
    neon: `<rect x="${x0 - 2}" y="${y0 - 2}" width="64" height="20" rx="7" fill="none" stroke="${c}" stroke-opacity=".3" stroke-width="5"/><rect x="${x0}" y="${y0}" width="60" height="16" rx="5" fill="#1b1016" fill-opacity=".85" stroke="${c}" stroke-width="1.6"/>`,
    gold: `<rect x="${x0}" y="${y0}" width="60" height="16" rx="3" fill="#e0b23a" stroke="#7a5a12" stroke-width="1.6"/><path d="M${x0 + 3} ${y0 + 2} H${x1 - 3}" stroke="#fff2b0"/><circle cx="${x0 + 2.8}" cy="${m}" r="1" fill="#7a5a12"/><circle cx="${x1 - 2.8}" cy="${m}" r="1" fill="#7a5a12"/>`,
  };
  const text: Record<string, [string, string, number]> = {
    bubble: [c, INK, 2], wood: ['#fff3d6', '#4a2a14', 3], ribbon: ['#fff', INK, 3], neon: ['#fff', c, 2], gold: ['#5a3a06', '#fff2b0', 2],
  };
  const [fill, stroke, w] = text[id] ?? [c, INK, 3];
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + (plates[id] ?? '')
    + `<text x="0" y="${y1 - 3.5}" text-anchor="middle" font-family="Luckiest Guy, Arial Black, sans-serif" font-size="10.5" fill="${fill}" stroke="${stroke}" stroke-width="${w}" paint-order="stroke" stroke-linejoin="round">Tardi</text>`
    + mascotSvg(teamColor, hat, skin, face).replace('<svg ', '<svg x="-16" y="-9" width="34" height="26" ')
    + `</svg>`;
}

/** A medal card in the medal frame look (render/finales.ts SPLASHES; `.splash-<id>` in style.css). */
export function splashArt(id: string, teamColor = 0xe04848): string {
  return `<div class="splash-art" aria-hidden="true"><div class="medal-pop splash-${id}" style="--team:${hex(teamColor)}"><span class="medal-icon">💥</span><span class="medal-words"><b>${t('Big hit')}</b></span></div></div>`;
}

/** An emote's bubble (render/emotes.ts; popped over a tardi by Renderer.emote). */
export function emoteArt(id: string): string {
  const e = EMOTES.find((x) => x.id === id) ?? EMOTES[0];
  return `<div class="emote-art emote-${e.anim ?? 'pop'}" aria-hidden="true"><span class="emote-icon">${e.icon}</span><small>${t(e.name)}</small></div>`;
}

/** A corner of the match screen in the HUD theme (ui/hudThemes.ts; the real thing is CSS in style.css). */
export function hudSvg(id: string): string {
  const th = hudThemeById(id);
  const grad = th.face.startsWith('linear-gradient');
  const stops = grad ? [...th.face.matchAll(/#[0-9a-f]{3,8}/gi)].map((m) => m[0]) : [];
  const face = grad ? `url(#hud-${th.id})` : th.face || '#fff8ec';
  const edge = th.edge || INK;
  const text = th.text || INK;
  const r = th.radius ?? 10;
  const glow = th.glow ? ` filter="drop-shadow(0 0 2px ${th.glow})"` : '';
  const font = th.font ?? 'Luckiest Guy, Arial Black, sans-serif';
  const btn = (x: number, y: number, w: number, h: number, label: string, size = 9) =>
    `<g${glow}><rect x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="${Math.min(r, h / 2) * 0.5}" fill="${edge}"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(r, h / 2) * 0.5}" fill="${face}" stroke="${edge}" stroke-width="1.6"/></g>`
    + `<text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-family='${font}' font-weight="800" font-size="${size}" fill="${text}">${label}</text>`;
  return `<svg viewBox="-40 -30 80 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + (grad ? `<defs><linearGradient id="hud-${th.id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / Math.max(1, stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>` : '')
    + `<rect x="-40" y="-30" width="80" height="60" fill="#7fc4e8"/><path d="M-40 12 Q-20 2 0 10 T40 6 V30 H-40Z" fill="#8a7a6a"/><path d="M-40 12 Q-20 2 0 10 T40 6" fill="none" stroke="#5fae3a" stroke-width="3"/>`
    + btn(-36, -26, 13, 12, '≡', 10)
    + `<rect x="-18" y="-23" width="36" height="7" rx="${Math.min(r, 3.5)}" fill="${face}" stroke="${edge}" stroke-width="1.6"/><rect x="0" y="-21.6" width="11" height="4.2" fill="#e04848"/>`
    + btn(23, -26, 13, 12, '♪', 9)
    + btn(-36, 8, 17, 16, '45', 10)
    + btn(2, 12, 34, 12, '🚀 ✦', 8)
    + `</svg>`;
}
