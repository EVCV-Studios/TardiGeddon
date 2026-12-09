// Earn a look by sharing: the player-facing side (rules and the two looks in
// shop/shareRewards.ts, the grant in server/shareRewards.ts). We reward the tap
// on Share, say so plainly, and never post anything for the player: sharing is
// always their own share sheet or the copy fallback. Nothing here loads the sim
// or Pixi, so the menu can use it.

import { account, claimShareReward } from '../account/session';
import { ageSignal } from '../shop/ageSignals';
import { promoItem } from '../shop/catalog';
import { shareRewardItem, shareRewardState, type ShareKind, type ShareRewardState } from '../shop/shareRewards';
import { showRewardPop } from './rewardPop';
import { itemArt } from './shop';
import { t } from '../i18n/i18n';

/** How the share ended (ui/share.ts, ui/shareWords.ts). Only 'cancelled' and 'failed' earn nothing. */
export type ShareEnd = 'shared' | 'copied' | 'saved' | 'cancelled' | 'failed';

/** The look this kind of share earns, for its name and picture. */
export function shareLook(kind: ShareKind) {
  return promoItem(shareRewardItem(kind))!;
}

/**
 * What to show this player for one kind of share (shop/shareRewards.ts): how to
 * get it, got it, sign in first, or nothing at all (a child, or an age the
 * store can't tell us). In the phone apps this asks the store's age signal (once
 * a visit; shop/ageSignals.ts), the same as the coin shop does.
 */
export async function shareState(kind: ShareKind): Promise<ShareRewardState> {
  const me = account().me;
  return shareRewardState(kind, { signedIn: !!me?.user, owned: me?.owned ?? [], age: await ageSignal() });
}

/** The small line by a Share button, until the look is earned. Null: nothing to say (earned, signed out, or not offered). */
export async function shareHint(kind: ShareKind): Promise<string | null> {
  if ((await shareState(kind)) !== 'earn') return null;
  const name = t(shareLook(kind).name);
  return kind === 'card' ? t('🎁 Share your match card once to get the {name} look.', { name }) : t('🎁 Share your best shot once to get the {name} look.', { name });
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** How to get the look, or that you have it, as a row of the Free stuff card. */
function lookRow(kind: ShareKind, state: ShareRewardState): HTMLElement {
  const look = shareLook(kind);
  const row = el('div', 'share-look');
  const art = el('div', 'share-look-art');
  art.innerHTML = itemArt(look);
  const words = el('div', 'share-look-words');
  const how =
    state === 'got'
      ? t('✅ Got it: find it in ✎ Customise team.')
      : state === 'signin'
        ? t('Sign in to earn it.')
        : kind === 'card'
          ? t('Finish a match and tap 📤 Share on the results.')
          : t('Finish a match where someone gets hit and tap 🎯 Share best shot on the results.');
  words.append(el('b', 'share-look-name', t(look.name)), el('span', 'share-look-how', how));
  if (state === 'got') row.classList.add('got');
  row.append(art, words);
  return row;
}

/**
 * The Free stuff page's "Share and get a look" card: both looks with their
 * pictures and whether you have them. Says plainly it's a reward for tapping
 * Share. Not there at all for a player the age rule leaves out (it waits for
 * the store's age signal in the phone apps, so it appears a moment late).
 */
export function shareRewardCard(): HTMLElement {
  const card = el('section', 'card free-way share-card');
  card.hidden = true;
  const head = el('div', 'free-way-head');
  head.append(el('span', 'free-way-icon', '📣'), el('b', 'free-way-title', t('Share and get a look')));
  card.append(head, el('p', 'free-way-text', t('A reward for tapping Share, once for each look: share your match card, and share your best shot. We never post for you and can’t see what you share. These looks are never sold.')));
  void Promise.all([shareState('card'), shareState('shot')]).then(([cardState, shotState]) => {
    if (cardState === 'none' || shotState === 'none') return;
    const looks = el('div', 'share-looks');
    looks.append(lookRow('card', cardState), lookRow('shot', shotState));
    card.append(looks);
    card.hidden = false;
  });
  return card;
}

/** The first hint among these kinds that still has something to say (one line is enough under the buttons). */
export async function firstShareHint(kinds: readonly ShareKind[]): Promise<string | null> {
  for (const k of kinds) {
    const h = await shareHint(k);
    if (h) return h;
  }
  return null;
}

/**
 * Call after the player's Share finished. Asks the server for the look (once;
 * only when this player is offered it, so a child's tap does nothing) and shows
 * the reward pop-up the first time. Quiet when it fails: sharing itself worked.
 */
export async function earnShareReward(kind: ShareKind, end: ShareEnd): Promise<void> {
  if (end === 'cancelled' || end === 'failed') return;
  if ((await shareState(kind)) !== 'earn') return;
  try {
    const r = await claimShareReward(kind);
    if (!r.granted) return;
    const look = shareLook(kind);
    showRewardPop({
      badge: '📣',
      title: t('A look for sharing!'),
      text: t('Thanks for sharing TardiGeddon! The {name} look is yours to keep. Find it in ✎ Customise team.', { name: t(look.name) }),
      items: [look.id],
      button: t('Brilliant!'),
    });
  } catch {
    /* offline, or the server said no: nothing is lost, the next share asks again */
  }
}
