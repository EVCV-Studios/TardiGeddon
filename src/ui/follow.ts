// "Follow us": a row of links to the game's social accounts (src/social.ts).
// Shown in the Shop's Free stuff page, in Settings and at the end of News.
// Plain links that open outside the game; nothing is counted or rewarded.

import { FOLLOW } from '../social';
import { t } from '../i18n/i18n';

export function followBlock(cls = ''): HTMLElement {
  const box = document.createElement('section');
  box.className = 'follow-us' + (cls ? ` ${cls}` : '');
  const title = document.createElement('h3');
  title.className = 'follow-title';
  title.textContent = t('📣 Follow TardiGeddon');
  const note = document.createElement('p');
  note.className = 'follow-note';
  note.textContent = t('New looks, clips and news, first.');
  const row = document.createElement('div');
  row.className = 'follow-links';
  for (const f of FOLLOW) {
    const a = document.createElement('a');
    a.className = 'follow-link';
    a.href = f.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = f.label;
    a.setAttribute('aria-label', t('TardiGeddon on {site}', { site: f.label }));
    row.append(a);
  }
  box.append(title, note, row);
  return box;
}
