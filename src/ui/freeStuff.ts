// The Shop's "Free stuff" page: every way to get coins, Slime and looks without
// paying, with how close you are (docs/SHOP_REWORK.md §4). Only shows what the
// game already gives: invites, levels, Today goals and stamps, event hats,
// Slime from matches. Then the Follow us links, which are never rewarded.

import type { MeResponse } from '../account/session';
import type { HubContext } from './hub';
import { inviteCard } from './account';
import { aheadText, levelPill } from './levels';
import { eventPerks } from './drops';
import { followBlock } from './follow';
import { shareRewardCard } from './shareReward';
import { challengePrizesCard } from './challengePrizes';
import { mascotSvg } from './mascot';
import { loadProfiles } from './teams';
import { seasonEnds, seasonsOn } from '../render/seasons';
import { LEVEL_COINS, nextCoinLevel } from '../shop/levels';
import { INVITE_COINS } from '../shop/rewards';
import { formatNumber } from '../shop/catalog';
import { t } from '../i18n/i18n';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** One way to earn: an icon, a title, a line of what it pays, and optional extras. */
function way(icon: string, title: string, text: string, ...extra: (HTMLElement | string)[]): HTMLElement {
  const box = el('section', 'card free-way');
  const head = el('div', 'free-way-head');
  head.append(el('span', 'free-way-icon', icon), el('b', 'free-way-title', title));
  box.append(head, el('p', 'free-way-text', text), ...extra);
  return box;
}

export function freeStuff(me: MeResponse, ctx: HubContext): HTMLElement {
  const page = el('div', 'free-stuff');
  page.append(el('p', 'free-intro', t('Coins and looks you can get without paying. Everything here is earned by playing or by bringing friends.')));

  if (!me.user) {
    const b = el('button', 'big-btn', t('Sign in to start collecting'));
    b.onclick = () => ctx.go('account');
    page.append(way('🔑', t('Sign in first'), t('Earn Slime every game you play, unlock weapons and looks, and keep them on every device.'), b));
  }

  // Invite friends: the biggest free coins. The Account page's own card, so the two never differ.
  if (me.invite) page.append(inviteCard(me, me.invite, ctx));
  else if (!me.user) page.append(way('🎁', t('Invite friends'), t('You both get {coins} coins!', { coins: formatNumber(INVITE_COINS) })));

  // Levels: free coins at 10, 20, 30, 40 and 50.
  if (me.level) {
    const next = nextCoinLevel(me.level.level);
    const extra: HTMLElement[] = [levelPill(me.level)];
    if (me.level.coinsWaiting) extra.push(el('p', 'free-way-note', t('🪙 {n} coins are waiting for you: confirm your email to collect them.', { n: formatNumber(me.level.coinsWaiting) })));
    page.append(
      way('⭐', t('Level up'), next ? t('Level {n} pays {coins} free coins. Every level pays Slime.', { n: next, coins: LEVEL_COINS[next] }) : aheadText(me.level.level), ...extra),
    );
  } else {
    const coins = Object.entries(LEVEL_COINS).map(([l, c]) => t('Level {n}: {coins} coins', { n: l, coins: c })).join(' · ');
    page.append(way('⭐', t('Level up'), coins));
  }

  // Today goals and Moss stamps (Slime): on the lobby's Today card.
  const today = el('button', 'hud-btn', t('See today’s goals'));
  today.onclick = () => ctx.go('lobby');
  page.append(way('🌿', t('Today goals and Moss stamps'), t('Three goals a day pay 20 Slime each, and every 7th Moss stamp pays 150 Slime. Stamps never reset.'), today));

  // Weekly challenge prizes: coins for the best scores of the week (ui/challengePrizes.ts; paid by the server).
  page.append(challengePrizesCard(me));

  // An event on now: its hat, free for finishing a match.
  for (const on of seasonsOn()) {
    const team = loadProfiles()[0];
    const art = el('div', 'free-way-art');
    art.innerHTML = mascotSvg(team.color, on.season.hat);
    page.append(way(on.season.emoji, t(on.season.name), `${eventPerks(on.season.hat)} ${t('Until {date}.', { date: seasonEnds(on.season) })}`, art));
  }

  // Slime from every match.
  page.append(way('🟢', t('Slime from every match'), t('Earn Slime in every online game and in one-on-one games against the CPU (up to 200 Slime a day from CPU games). Unlocked weapons appear in the matches you start.')));

  // Two looks for tapping Share (shop/shareRewards.ts): there once the age rule has said yes.
  page.append(shareRewardCard());

  page.append(followBlock('card'));
  page.append(el('p', 'shop-fair', t('✅ Fair play: coins only buy looks. Weapons are unlocked with Slime, which you earn by playing.')));
  return page;
}
