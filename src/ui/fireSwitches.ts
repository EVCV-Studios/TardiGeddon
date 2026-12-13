// The switches for how Fire works: tap to fire, and the power bar's speed and
// bounce. Shown in Settings → Game controls and, behind the "?" by the weapon
// button, in a match.

import { DRAG_AIMS, controls, type Controls, type DragAim } from '../input/controls';
import { t } from '../i18n/i18n';

// (A new name in 1.12.0, when letting go to throw became the usual way: everyone is asked once more.)
const SEEN = 'tardigeddon.dragThrowIntro';

/** Has the player been shown the drag-to-aim choice (it opens by itself once, in their first local match)? */
export function dragIntroSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return true;
  }
}

export function markDragIntroSeen(): void {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    /* shown again next visit */
  }
}

/** The Off / Aim / Aim and fire buttons on their own (the tutorial's drag step shows them too). */
export function dragChoice(save: (next: Controls) => void, labelledBy: string): HTMLElement {
  const now = controls().dragAim;
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-labelledby', labelledBy);
  const names: Record<DragAim, string> = { off: t('Off'), point: t('Aim'), fire: t('Aim and fire') };
  for (const id of DRAG_AIMS) {
    const b = document.createElement('button');
    b.className = 'seg-btn' + (now === id ? ' on' : '');
    b.dataset.drag = id;
    b.textContent = names[id];
    b.setAttribute('aria-pressed', String(now === id));
    b.onclick = () => save({ ...controls(), dragAim: id });
    seg.append(b);
  }
  return seg;
}

/** What dragging from your own tardigrade does, with what each choice means. */
function dragRow(save: (next: Controls) => void): HTMLElement {
  const r = document.createElement('div');
  r.className = 'access-row access-row-wide';
  const name = document.createElement('b');
  name.textContent = t('Drag from your tardigrade');
  name.id = 'access-dragaim';
  const note = document.createElement('span');
  note.className = 'account-note';
  note.textContent = t('Aim: the crosshair follows your finger, and Fire works as usual. Aim and fire: how far you drag sets the power and letting go throws; let go close to your tardigrade to cancel. Off: dragging moves the map instead.');
  const label = document.createElement('div');
  label.className = 'access-text';
  label.append(name, note);
  r.append(label, dragChoice(save, name.id));
  return r;
}

export function fireSwitches(save: (next: Controls) => void): HTMLElement[] {
  const row = (key: 'tapFire' | 'slowPower' | 'powerBounce', title: string, help: string) => {
    const on = controls()[key];
    const r = document.createElement('div');
    r.className = 'access-row';
    const b = document.createElement('button');
    b.className = 'seg-btn' + (on ? ' on' : '');
    b.textContent = on ? t('On') : t('Off');
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', String(on));
    const name = document.createElement('b');
    name.textContent = title;
    name.id = `access-${key.toLowerCase()}`;
    b.setAttribute('aria-labelledby', name.id);
    const note = document.createElement('span');
    note.className = 'account-note';
    note.textContent = help;
    const label = document.createElement('div');
    label.className = 'access-text';
    label.append(name, note);
    b.onclick = () => save({ ...controls(), [key]: !on });
    r.append(label, b);
    return r;
  };
  return [
    dragRow(save),
    row('tapFire', t('Tap to fire'), t('No holding: tap Fire once to start charging a shot and again to let go. Works with keys, mouse and touch.')),
    row('slowPower', t('Slower power bar'), t('Throws charge up at half speed, so it’s easier to let go at the right power while you learn. Only for you: other players keep their own.')),
    row('powerBounce', t('Power bar goes back down'), t('At full power the bar falls back and rises again until you let go, instead of throwing by itself.')),
  ];
}
