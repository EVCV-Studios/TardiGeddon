// Weekly challenge prizes in the menu (rules: src/challenge/prizes.ts, plan:
// docs/SHOP_REWORK.md §4b): the "This week's prizes" card on the Free stuff
// page, the prize line under the challenge boards, and the pop-up for coins
// that came in. The server settles and pays; this only shows.

import { CHALLENGE_KINDS, type ChallengeKind } from '../challenge/meta';
import {
  GOLD_DAYS_NEEDED,
  GOLD_ROPE_SECONDS,
  GOLD_TARGETS,
  GOLD_WEEK_COINS,
  PODIUM_COINS,
  PRIZE_MIN_ACCOUNT_DAYS,
  PRIZE_MIN_MATCHES,
  WEEK_COINS_MAX,
  type ChallengeNews,
  type Eligibility,
  type KindStatus,
} from '../challenge/prizes';
import type { MeResponse } from '../account/session';
import { legalLink } from './account';
import { challengeTitle, prizeSponsorText, resultText } from './challenge';
import { formatNumber } from '../shop/catalog';
import { t } from '../i18n/i18n';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** What the prizes are, in one sentence (the amounts come from the rules, never typed here). */
export function prizeRulesText(): string {
  return t('The best score of the week in each daily challenge wins coins: {first} for 1st, {second} for 2nd, {third} for 3rd and {rest} each for 4th to 10th. Gold on {days} of the 7 days pays {gold} more. Up to {max} coins a week.', {
    first: PODIUM_COINS[0],
    second: PODIUM_COINS[1],
    third: PODIUM_COINS[2],
    rest: PODIUM_COINS[3],
    days: GOLD_DAYS_NEEDED,
    gold: GOLD_WEEK_COINS,
    max: WEEK_COINS_MAX,
  });
}

/** What counts as gold in a challenge. */
function goldText(kind: ChallengeKind): string {
  return kind === 'rope'
    ? t('Gold is reaching the flag in {s} seconds or less.', { s: GOLD_ROPE_SECONDS })
    : t('Gold is {n} or more targets popped.', { n: GOLD_TARGETS });
}

/** What is missing before a player can win coins, one line each. */
function missingLines(e: Eligibility): string[] {
  return e.missing.map((m) =>
    m === 'email'
      ? t('Confirm your email (on the Account page).')
      : m === 'age'
        ? t('Your account must be at least {n} days old ({left} to go).', { n: PRIZE_MIN_ACCOUNT_DAYS, left: e.daysLeft })
        : t('Play {total} matches in all ({left} to go).', { total: PRIZE_MIN_MATCHES, left: e.matchesLeft }),
  );
}

/** One challenge: its name, how you're doing, and what gold takes. */
function kindBlock(kind: ChallengeKind, s: KindStatus | undefined): HTMLElement {
  const box = el('div', 'prize-kind');
  box.append(el('b', 'prize-kind-title', challengeTitle(kind)));
  if (s) {
    const line = el('div', 'prize-kind-line');
    if (s.best) {
      line.append(el('span', '', t('Best: {result}', { result: resultText(kind, s.best.value, s.best.ticks) })));
      if (s.place) line.append(el('span', '', t('Place {n}', { n: s.place })));
      if (s.prize) line.append(el('span', 'prize-now', t('🪙 {n} coins right now', { n: formatNumber(s.prize) })));
    } else {
      line.append(el('span', '', t('No score yet this week.')));
    }
    box.append(line, el('div', 'prize-gold', t('🥇 Gold days: {n} of {total}', { n: s.gold, total: GOLD_DAYS_NEEDED })));
  }
  box.append(el('div', 'prize-hint', goldText(kind)));
  return box;
}

/** "This week's prizes" for the Free stuff page. */
export function challengePrizesCard(me: MeResponse): HTMLElement {
  const box = el('section', 'card free-way prize-week');
  const head = el('div', 'free-way-head');
  head.append(el('span', 'free-way-icon', '🏆'), el('b', 'free-way-title', t('This week’s prizes')));
  box.append(head, el('p', 'free-way-text', prizeRulesText()));

  const s = me.challengePrizes;
  const kinds = el('div', 'prize-kinds');
  for (const kind of CHALLENGE_KINDS) kinds.append(kindBlock(kind, s?.kinds.find((k) => k.kind === kind)));
  box.append(kinds);

  if (s) {
    // Can this player win coins? If not, why not (they still play and show on the boards).
    if (s.eligible.ok) box.append(el('p', 'free-way-note prize-ok', t('✅ You can win coins.')));
    else {
      const why = el('div', 'prize-why');
      why.append(el('b', '', t('You can’t win coins yet:')));
      const list = el('ul', 'prize-why-list');
      for (const line of missingLines(s.eligible)) list.append(el('li', '', line));
      why.append(list, el('span', 'prize-hint', t('You still play and show on the boards. Coins go to the next player down.')));
      box.append(why);
    }
    if (s.last?.wins.length) {
      const last = el('div', 'prize-last');
      last.append(el('b', '', t('Last week’s prizes')));
      for (const w of s.last.wins) {
        const text = w.reason === 'gold' ? t('Gold week in {challenge}: {coins} coins', { challenge: challengeTitle(w.kind), coins: w.coins }) : t('{place} in {challenge}: {coins} coins', { place: placeLabel(w.place ?? 0), challenge: challengeTitle(w.kind), coins: w.coins });
        last.append(el('span', '', w.held ? `${text} ${t('(being checked)')}` : text));
      }
      box.append(last);
    }
  } else box.append(el('p', 'prize-hint', t('To win coins: a confirmed email, an account at least {days} days old and {matches} matches played.', { days: PRIZE_MIN_ACCOUNT_DAYS, matches: PRIZE_MIN_MATCHES })));
  box.append(el('p', 'prize-hint', t('Weeks run Monday to Sunday (UTC). Prizes are paid as free coins on the Tuesday after.')));
  const rules = el('p', 'prize-hint prize-sponsor', `${prizeSponsorText()} `);
  rules.append(legalLink('terms-of-service', t('Full rules: Terms, section 5.15')));
  box.append(rules);
  return box;
}

/** A place as a short label: medals for the top three, then #4. */
export function placeLabel(n: number): string {
  return ['🥇', '🥈', '🥉'][n - 1] ?? `#${n}`;
}

/** The pop-up's words: what was won, from the news the server gave once. */
export function challengeNewsText(news: ChallengeNews): string {
  const lines = news.wins.map((w) => (w.reason === 'gold' ? t('Gold week in {challenge}: {coins} coins', { challenge: challengeTitle(w.kind), coins: w.coins }) : t('{place} in {challenge}: {coins} coins', { place: placeLabel(w.place ?? 0), challenge: challengeTitle(w.kind), coins: w.coins })));
  return `${t('Last week’s challenge prizes are in, as free coins.')} ${lines.join(' · ')}`;
}
