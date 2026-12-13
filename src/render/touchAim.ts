// Aiming by dragging, made visible: on a touch screen a ring round the tardi
// whose turn it is (with "Drag to aim" until the player has done it once), and
// while dragging a line to the finger (for a thrown weapon, the curve it would fly) with the angle and the last shot's power
// written above it, clear of the finger.

import { Container, Graphics, Text } from 'pixi.js';
import { PALETTE, VIEW } from './palette';
import { t } from '../i18n/i18n';

const KEY = 'tardigeddon.dragAim';

/** Letting go this close to your tardigrade (screen pixels) calls a drag-fired throw off. */
export const DRAG_CANCEL_PX = 44;

/** The power (0..1000) a drag this many screen pixels long asks for: full at a comfortable thumb's reach. */
export function dragPower(d: number, screenW: number, screenH: number): number {
  const full = dragFull(screenW, screenH);
  return Math.round(1000 * Math.max(0, Math.min(1, (d - DRAG_CANCEL_PX) / (full - DRAG_CANCEL_PX))));
}

/** How long a full-power drag is, in screen pixels. */
export function dragFull(screenW: number, screenH: number): number {
  return Math.max(130, Math.min(230, Math.min(screenW, screenH) * 0.38));
}

function learnt(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function label(size: number): Text {
  const text = new Text({
    text: '',
    style: { fontFamily: 'Nunito, Arial, Hiragino Sans, Yu Gothic, Noto Sans JP, sans-serif', fontWeight: '800', fontSize: size, fill: '#ffffff', stroke: { color: '#1b1016', width: 4, join: 'round' } },
  });
  text.resolution = 3;
  text.anchor.set(0.5);
  return text;
}

export interface AimScene {
  /** The tardi aiming, where it's drawn (world units). */
  x: number;
  y: number;
  /** Its crosshair. */
  cx: number;
  cy: number;
  /** Degrees above level (negative: below). */
  degrees: number;
  /** The finger is near the top of the screen: write the angle beside it, not above, where the hint and the clock are. */
  nearTop: boolean;
  /** The tutorial's example: draw a finger, pressed or just let go. */
  finger: 'down' | 'up' | null;
  /** The power the arc is drawn at, when it isn't the drag's own (0..1000). */
  arcPower: number | null;
  /** Letting go throws (the tip says so). */
  throws: boolean;
  /** Power of this team's last throw, 0..1000, if this weapon is thrown and it has thrown before. */
  lastPower: number | null;
  /** Where a thrown weapon would fly from this drag (world units), drawn in place of a straight line. */
  arc: { x: number; y: number }[] | null;
  /** The match's guide is the short one: the arc fades out along the way. */
  arcFades: boolean;
  /** The finger or pointer dragging to aim, in world units. */
  drag: { x: number; y: number } | null;
  /** A touch screen: show where to grab. */
  touch: boolean;
  charging: boolean;
  zoom: number;
  time: number;
  /** The team's aim look: its marker colour and laser, so the drag matches the crosshair. */
  color: number;
  laser?: number;
  /** Draws the team's marker (ring and cross hairs, heart, star…) at a point; the size is in world units. */
  marker: (g: Graphics, x: number, y: number, r: number) => void;
  /** "Aim and fire" is on: the power the throw has reached (0..1000) and the ring that cancels it. */
  fire: boolean;
  power: number;
  cancel: boolean;
  /** Radius of the cancel ring, in screen pixels. */
  cancelPx: number;
}

export class TouchAimView {
  readonly root = new Container();
  readonly g = new Graphics();
  private tip = label(14);
  private readout = label(16);
  private done = learnt();

  constructor() {
    this.root.addChild(this.g, this.tip, this.readout);
    this.hide();
  }

  /** The player has aimed by dragging: the written tip isn't needed again. */
  used(): void {
    if (this.done) return;
    this.done = true;
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* shown again next visit */
    }
  }

  hide(): void {
    this.g.clear();
    this.tip.visible = false;
    this.readout.visible = false;
  }

  draw(a: AimScene): void {
    this.hide();
    // Sizes stay the same on screen however far the view is zoomed.
    const k = 1 / a.zoom;
    const g = this.g;
    if (a.drag) {
      const { x, y } = a.drag;
      const line = a.laser ?? a.color;
      if (a.arc && a.arc.length) {
        // The real flight: a faint tether to the finger, then dots along the curve.
        g.moveTo(a.x, a.y).lineTo(x, y).stroke({ width: 2 * k, color: line, alpha: 0.35, cap: 'round' });
        const n = a.arc.length;
        a.arc.forEach((q, i) => {
          const al = a.arcFades ? 1 - (0.7 * i) / n : 1;
          const r = (i === n - 1 ? 5 : 3.4) * k;
          g.circle(q.x, q.y, r).fill({ color: line, alpha: al }).stroke({ width: 1.6 * k, color: PALETTE.outline, alpha: al });
        });
      } else {
        // The drag line is drawn like the game draws everything: ink outline, flat colour on top.
        g.moveTo(a.x, a.y).lineTo(x, y).stroke({ width: 6 * k, color: PALETTE.outline, alpha: 0.5, cap: 'round' });
        g.moveTo(a.x, a.y).lineTo(x, y).stroke({ width: 3 * k, color: line, alpha: 0.95, cap: 'round' });
      }
      if (a.fire) {
        // The cancel ring: let go inside it and nothing is thrown.
        const r = a.cancelPx * k;
        const col = a.cancel ? 0xff6b6b : 0xffffff;
        const DASH = 16;
        for (let i = 0; i < DASH; i++) {
          const from = (i * 2 * Math.PI) / DASH;
          g.moveTo(a.x + Math.cos(from) * r, a.y + Math.sin(from) * r).arc(a.x, a.y, r, from, from + Math.PI / DASH);
        }
        g.stroke({ width: 5 * k, color: PALETTE.outline, alpha: 0.45, cap: 'round' });
        for (let i = 0; i < DASH; i++) {
          const from = (i * 2 * Math.PI) / DASH;
          g.moveTo(a.x + Math.cos(from) * r, a.y + Math.sin(from) * r).arc(a.x, a.y, r, from, from + Math.PI / DASH);
        }
        g.stroke({ width: 2.5 * k, color: col, alpha: a.cancel ? 1 : 0.7, cap: 'round' });
      }
      a.marker(g, x, y, 11 * k);
      const angle = `${a.degrees}°`;
      this.readout.text = a.fire
        ? a.cancel
          ? t('Let go to cancel')
          : t('{angle} · power {power}%', { angle, power: Math.round(a.power / 10) })
        : a.lastPower === null
          ? a.arcPower === null
            ? angle
            : t('{angle} · curve at {power}% power', { angle, power: Math.round(a.arcPower / 10) })
          : t('{angle} · last power {power}%', { angle, power: Math.round(a.lastPower / 10) });
      this.readout.scale.set(k);
      if (a.nearTop) {
        // Beside the finger, on the side with the tardi (there's always room that way).
        const side = x >= a.x ? -1 : 1;
        this.readout.position.set(x + side * (this.readout.width / 2 + 34 * k), y + 34 * k);
      } else {
        this.readout.position.set(x, y - 62 * k);
      }
      this.readout.visible = true;
      if (a.finger) {
        const up = a.finger === 'up';
        this.tip.text = '👆';
        this.tip.scale.set((up ? 2.5 : 2.1) * k);
        this.tip.position.set(x + 4 * k, y + (up ? 34 : 22) * k);
        this.tip.visible = true;
      }
      return;
    }
    if (!a.touch || a.charging) return;
    const pulse = VIEW.calm ? 0 : Math.sin(a.time * 4) * 2;
    const r = (34 + (this.done ? 0 : pulse)) * k;
    const DASHES = 12;
    for (let i = 0; i < DASHES; i++) {
      const from = (i * 2 * Math.PI) / DASHES;
      const to = from + Math.PI / DASHES;
      g.moveTo(a.x + Math.cos(from) * r, a.y + Math.sin(from) * r).arc(a.x, a.y, r, from, to);
    }
    g.stroke({ width: 5 * k, color: PALETTE.outline, alpha: this.done ? 0.2 : 0.4, cap: 'round' });
    for (let i = 0; i < DASHES; i++) {
      const from = (i * 2 * Math.PI) / DASHES;
      g.moveTo(a.x + Math.cos(from) * r, a.y + Math.sin(from) * r).arc(a.x, a.y, r, from, from + Math.PI / DASHES);
    }
    g.stroke({ width: 2.5 * k, color: a.color, alpha: this.done ? 0.6 : 1, cap: 'round' });
    if (this.done) return;
    this.tip.text = a.throws ? t('👆 Drag out, then let go to throw') : t('👆 Drag to aim');
    this.tip.scale.set(k);
    this.tip.position.set(a.x, a.y + 52 * k);
    this.tip.visible = true;
  }
}
