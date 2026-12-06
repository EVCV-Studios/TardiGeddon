// Aiming by dragging, made visible: on a touch screen a ring round the tardi
// whose turn it is (with "Drag to aim" until the player has done it once), and
// while dragging a line to the finger with the angle and the last shot's power
// written above it, clear of the finger.

import { Container, Graphics, Text } from 'pixi.js';
import { PALETTE, VIEW } from './palette';
import { t } from '../i18n/i18n';

const KEY = 'tardigeddon.dragAim';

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
  /** Power of this team's last throw, 0..1000, if this weapon is thrown and it has thrown before. */
  lastPower: number | null;
  /** The finger or pointer dragging to aim, in world units. */
  drag: { x: number; y: number } | null;
  /** A touch screen: show where to grab. */
  touch: boolean;
  charging: boolean;
  zoom: number;
  time: number;
}

export class TouchAimView {
  readonly root = new Container();
  private g = new Graphics();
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
      g.moveTo(a.cx, a.cy).lineTo(x, y).stroke({ width: 4 * k, color: PALETTE.outline, alpha: 0.45 });
      g.moveTo(a.cx, a.cy).lineTo(x, y).stroke({ width: 2 * k, color: 0xffffff, alpha: 0.9 });
      g.circle(x, y, 30 * k).stroke({ width: 5 * k, color: PALETTE.outline, alpha: 0.5 });
      g.circle(x, y, 30 * k).stroke({ width: 2.5 * k, color: 0xffd84a });
      const angle = `${a.degrees}°`;
      this.readout.text = a.lastPower === null ? angle : t('{angle} · last power {power}%', { angle, power: Math.round(a.lastPower / 10) });
      this.readout.scale.set(k);
      this.readout.position.set(x, y - 62 * k);
      this.readout.visible = true;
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
    g.stroke({ width: 2.5 * k, color: 0xffffff, alpha: this.done ? 0.45 : 0.95, cap: 'round' });
    if (this.done) return;
    this.tip.text = t('👆 Drag to aim');
    this.tip.scale.set(k);
    this.tip.position.set(a.x, a.y + 52 * k);
    this.tip.visible = true;
  }
}
