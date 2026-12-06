// Player levels on screen (src/shop/levels.ts has the numbers, the server
// counts and pays): the pill by your name on the Stats page, the bar that
// fills on the results after a match, and the pop-up for a level reached.

import { MAX_LEVEL, LEVEL_COINS, LEVEL_SLIME, levelFor, nextCoinLevel } from '../shop/levels';
import { t } from '../i18n/i18n';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export interface LevelShown {
  xp: number;
  level: number;
  into: number;
  need: number;
}

/** What's ahead: the next level's Slime, and the next coin gift. */
export function aheadText(level: number): string {
  if (level >= MAX_LEVEL) return t('You’ve reached the top of the level track. Thank you for playing!');
  const coin = nextCoinLevel(level);
  const slime = t('Level {n}: {slime} Slime', { n: level + 1, slime: LEVEL_SLIME });
  return coin ? `${slime} · ${t('Level {n}: {coins} coins', { n: coin, coins: LEVEL_COINS[coin] })}` : slime;
}

/** A bar for how far into the level (full at the top). */
function bar(info: LevelShown, from = info.into): HTMLElement {
  const track = el('div', 'xp-bar');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(info.need || 1));
  track.setAttribute('aria-valuenow', String(info.need ? info.into : 1));
  const fill = el('i');
  const pct = (n: number) => (info.need ? Math.min(100, Math.round((n / info.need) * 100)) : 100);
  fill.style.width = `${pct(from)}%`;
  track.append(fill);
  // It fills from where it was (not with Calmer effects: they cut transitions).
  requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = `${pct(info.into)}%`)));
  return track;
}

/** The Stats page's pill: your level and how far into it. */
export function levelPill(info: LevelShown): HTMLElement {
  const pill = el('div', 'level-badge');
  pill.title = `${t('Your player level. You earn it by playing: finishing and winning matches, popping tardigrades and the daily challenge. It never goes down.')} ${aheadText(info.level)}`;
  pill.append(el('b', '', t('Level {n}', { n: info.level })), bar(info));
  pill.append(el('small', '', info.need ? t('{n} / {total} XP', { n: info.into, total: info.need }) : t('Top level')));
  return pill;
}

/** After a match: what it gave, and how far it moved you. `before` is the level the player was at when it began. */
export function progressBlock(gain: number, now: LevelShown, before?: LevelShown): HTMLElement {
  const box = el('div', 'gameover-xp');
  box.setAttribute('role', 'status');
  const up = !!before && now.level > before.level;
  const head = el('div', 'xp-head');
  head.append(el('b', '', up ? t('⬆️ Level {n}!', { n: now.level }) : t('Level {n}', { n: now.level })), el('span', '', t('+{n} XP', { n: gain })));
  const left = now.need - now.into;
  // (When a level was gained the bar starts empty: the new level's bar.)
  box.append(head, bar(now, up ? 0 : Math.max(0, now.into - gain)), el('small', '', now.need ? t('{n} XP to level {level}', { n: left, level: now.level + 1 }) : t('Top level')));
  return box;
}

/** The pop-up's words for levels reached. */
export function reachedText(from: number, to: number, slime: number, waitingCoins: number): string {
  const lead = to - from <= 1 ? t('You reached level {n}!', { n: to }) : t('You’re level {n}, from the matches you’ve played!', { n: to });
  const parts = [lead, t('{slime} Slime for the levels so far. Spend it in the Shop.', { slime })];
  if (waitingCoins > 0) parts.push(t('{coins} free coins are waiting for you: confirm your email on the Account page.', { coins: waitingCoins }));
  return parts.join(' ');
}

export { levelFor };
