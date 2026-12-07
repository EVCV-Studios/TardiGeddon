// "Did you know?": one line in the lobby after a match, pointing at something
// that's already there. Each is shown once, never during a match, never on top
// of another banner, and they can all be switched off (Settings →
// Accessibility → Tips). What has been shown stays on this device.

import { tk } from '../i18n/tk';
import { accessSettings } from './access';

export interface Tip {
  id: string;
  text: string;
  /** Said instead on touch screens. */
  touch?: string;
  /** Where "Take a look" goes. */
  open?: 'guide' | 'settings';
}

export const TIPS: Tip[] = [
  { id: 'lastshot', text: tk('Your last shot stays on screen as a faint line. Nudge your aim from it.') },
  { id: 'drag', text: tk('You can aim with the mouse: drag from your tardigrade. The wheel zooms.'), touch: tk('Drag from your tardigrade to aim, and pinch to zoom.') },
  { id: 'styles', text: tk('There are eight game styles. Try any of them in the Guide, under Ways to play.'), open: 'guide' },
  { id: 'fire', text: tk('Rather not hold Fire? Switch on Tap to fire in Settings → Game controls.'), open: 'settings' },
  { id: 'rules', text: tk('Make your own rules: Match setup → Customise. Reset takes you back.') },
  { id: 'school', text: tk('Tardi School has short lessons on the wind, cluster bombs and punching.') },
  { id: 'replays', text: tk('Every match is kept in Replays, so you can watch that shot again.') },
  { id: 'maps', text: tk('Draw your own battlefield in the Map editor, then pick it in Customise → Map.') },
];

const KEY = 'tardigeddon.tips';

export interface TipState {
  seen: string[];
  /** A match has been played since the last tip: the next visit to the lobby may show one. */
  due: boolean;
}

function load(): TipState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<TipState> | null;
    return { seen: Array.isArray(v?.seen) ? v.seen.filter((x) => typeof x === 'string') : [], due: v?.due === true };
  } catch {
    return { seen: [], due: false };
  }
}

function save(v: TipState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked */
  }
}

/** The tip on screen, until it's closed. */
let showing: Tip | null = null;

/** The next tip not yet shown. (Pure, for the tests.) */
export const nextTip = (s: TipState): Tip | null => (s.due ? (TIPS.find((x) => !s.seen.includes(x.id)) ?? null) : null);

export function noteMatchForTips(): void {
  showing = null;
  save({ ...load(), due: true });
}

/** The lobby's tip, if there's one to show; showing it counts. */
export function lobbyTip(): Tip | null {
  if (!accessSettings().tips) return null;
  if (showing) return showing;
  const s = load();
  const tip = nextTip(s);
  if (!tip) return null;
  save({ seen: [...s.seen, tip.id], due: false });
  return (showing = tip);
}

export function closeTip(): void {
  showing = null;
}
