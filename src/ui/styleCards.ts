// Game styles as picture cards: an icon on its own colour, and the name.
// Used in Match setup, its chooser on phones, and the Guide's "Ways to play".

import { SCHEME_PRESETS } from '../sim/schemes';
import { t } from '../i18n/i18n';
import { tk } from '../i18n/tk';

const LOOKS: Record<string, [icon: string, tint: string]> = {
  standard: ['💥', '#ffd84a'],
  quick: ['⚡', '#ffb347'],
  pro: ['🎯', '#8fd3ff'],
  chaos: ['🌪️', '#ff8f8f'],
  armoured: ['🛡️', '#c9d1d9'],
  bng: ['🚀', '#b7e58a'],
  artillery: ['🏰', '#e3c29b'],
  roperace: ['🏁', '#d7b8ff'],
  custom: ['🛠️', '#f2efe6'],
};

export const STYLE_IDS = [...SCHEME_PRESETS.map((p) => p.id), 'custom'];

const CUSTOM = { name: tk('Custom'), blurb: tk('Your own rules: change anything below.') };

export const styleInfo = (id: string) => SCHEME_PRESETS.find((p) => p.id === id) ?? CUSTOM;

/** A style's picture: its icon on its own colour. */
export function styleIcon(id: string): HTMLSpanElement {
  const [icon, tint] = LOOKS[id] ?? LOOKS.custom;
  const pic = document.createElement('span');
  pic.className = 'style-pic';
  pic.setAttribute('aria-hidden', 'true');
  pic.style.setProperty('--tint', tint);
  pic.textContent = icon;
  return pic;
}

/** A card's button: its picture and name (and, for the choosers, what it is). */
export function styleCard(id: string, withBlurb = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'style-card';
  b.dataset.style = id;
  const pic = styleIcon(id);
  const name = document.createElement('span');
  name.className = 'style-name';
  name.textContent = t(styleInfo(id).name);
  b.append(pic, name);
  if (withBlurb) {
    const d = document.createElement('span');
    d.className = 'style-what';
    d.textContent = t(styleInfo(id).blurb);
    b.append(d);
  }
  return b;
}

/** Every style with its blurb, over the menu (phones, where they don't fit in the page). */
export function chooseStyle(host: HTMLElement, now: string, onPick: (id: string) => void): void {
  const overlay = document.createElement('div');
  overlay.className = 'editor-overlay';
  const box = document.createElement('div');
  box.className = 'editor practice-choice style-choice';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('Game style'));
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };
  const h = document.createElement('h2');
  h.className = 'editor-title';
  h.textContent = t('Game style');
  const options = STYLE_IDS.map((id) => {
    const b = styleCard(id, true);
    b.classList.add('practice-option');
    b.setAttribute('aria-pressed', String(id === now));
    b.onclick = () => {
      overlay.remove();
      onPick(id);
    };
    return b;
  });
  const cancel = document.createElement('button');
  cancel.className = 'hud-btn';
  cancel.textContent = t('Cancel');
  cancel.onclick = () => overlay.remove();
  box.append(h, ...options, cancel);
  overlay.append(box);
  host.append(overlay);
}
