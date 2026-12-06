// The switches for how Fire works: tap to fire, and the power bar's speed and
// bounce. Shown in Settings → Game controls and, behind the "?" by the weapon
// button, in a match.

import { controls, type Controls } from '../input/controls';
import { t } from '../i18n/i18n';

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
    row('tapFire', t('Tap to fire'), t('No holding: tap Fire once to start charging a shot and again to let go. Works with keys, mouse and touch.')),
    row('slowPower', t('Slower power bar'), t('Throws charge up at half speed, so it’s easier to let go at the right power while you learn. Only for you: other players keep their own.')),
    row('powerBounce', t('Power bar goes back down'), t('At full power the bar falls back and rises again until you let go, instead of throwing by itself.')),
  ];
}
