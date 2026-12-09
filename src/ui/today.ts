// The Today card in the lobby and its payout on the results screen: three
// small goals, carried-over ones, and the Moss stamps (src/shop/goals.ts has
// the rules; the server counts and pays: server/goals.ts). Signed out, the card
// counts on this device with the same rules and pays nothing, and says so.
// Quiet by design: one line, no pop-ups, no dots, nothing lost by staying away.

import { account, onAccountChange, ownedItems } from '../account/session';
import { wishList } from '../account/tryOn';
import { closestSlimeWish } from '../shop/fitting';
import { GOALS, GOAL_SLIME, STAMP_EVERY, STAMP_SLIME, advance, dailyGoals, stampsToNext, type GoalFacts, type GoalShown, type TodayShown } from '../shop/goals';
import { t } from '../i18n/i18n';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const KEY = 'tardigeddon.today';
const utcDay = () => new Date().toISOString().slice(0, 10);

interface Local {
  day: string;
  progress: Record<string, number>;
  stamps: number;
  stampDay: string;
}

function loadLocal(): Local {
  const day = utcDay();
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Local> | null;
    const stamps = typeof v?.stamps === 'number' && v.stamps >= 0 ? Math.floor(v.stamps) : 0;
    const stampDay = typeof v?.stampDay === 'string' ? v.stampDay : '';
    const progress = v?.day === day && v.progress && typeof v.progress === 'object' ? v.progress : {};
    return { day, progress, stamps, stampDay };
  } catch {
    return { day, progress: {}, stamps: 0, stampDay: '' };
  }
}

function saveLocal(l: Local): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    /* kept for this visit only */
  }
}

/** A signed-out finished match, counted on the device. */
export function noteLocalMatch(f: GoalFacts): void {
  const l = loadLocal();
  for (const g of dailyGoals(l.day)) l.progress[g.id] = advance(g, Math.max(0, Number(l.progress[g.id]) || 0), f);
  if (l.stampDay !== l.day) {
    l.stampDay = l.day;
    l.stamps++;
  }
  saveLocal(l);
}

/** What the card shows: the account's goals, or this device's. */
export function todayShown(): TodayShown {
  const mine = account().me?.today;
  if (account().me?.user && mine) return mine;
  const l = loadLocal();
  return {
    day: l.day,
    stamps: l.stamps,
    goals: dailyGoals(l.day).map((g): GoalShown => {
      const progress = Math.min(g.target, Math.max(0, Number(l.progress[g.id]) || 0));
      return { id: g.id, progress, target: g.target, done: progress >= g.target };
    }),
  };
}

const goalText = (id: string): string => (GOALS[id] ? t(GOALS[id].text) : id);

/** The seven stamp dots: how far through this run of seven. */
function stampRow(stamps: number): HTMLElement {
  const row = el('span', 'moss-stamps');
  const into = stamps % STAMP_EVERY;
  for (let i = 0; i < STAMP_EVERY; i++) row.append(el('i', i < into ? 'on' : ''));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', t('Moss stamps: {n} of {total} towards the next reward', { n: into, total: STAMP_EVERY }));
  return row;
}

/** Fill the lobby's Today card, and keep it up to date while it's on screen. */
export function mountToday(box: HTMLElement): void {
  const draw = () => {
    const s = todayShown();
    const signedIn = !!account().me?.user;
    const done = s.goals.filter((g) => g.done && !g.carried).length;
    const today = s.goals.filter((g) => !g.carried).length;
    const head = el('summary', 'today-head');
    head.append(el('b', '', `⭐ ${t('Today')}`), el('span', 'today-count', `${done}/${today}`), stampRow(s.stamps));
    const goalRow = (g: GoalShown): HTMLElement => {
      const li = el('li', g.done ? 'done' : '');
      li.append(el('span', 'tick', g.done ? '✓' : '○'), el('span', 'goal', goalText(g.id)));
      if (g.target > 1) li.append(el('small', '', `${g.progress}/${g.target}`));
      li.append(el('small', 'reward', t('+{n} Slime', { n: GOAL_SLIME })));
      if (g.carried) li.title = t('Carried over from an earlier day');
      return li;
    };
    const list = el('ul', 'today-list');
    for (const g of s.goals) if (!g.carried) list.append(goalRow(g));
    // Goals left from earlier days: one line that opens, so they never push the lobby off the screen.
    const carried = s.goals.filter((g) => g.carried);
    if (carried.length) {
      const more = el('details', 'today-carried');
      more.open = box.querySelector<HTMLDetailsElement>('.today-carried')?.open ?? false;
      const left = carried.filter((g) => !g.done).length;
      more.append(el('summary', '', t('↺ From earlier days: {left} of {n} left', { left, n: carried.length })));
      const sub = el('ul', 'today-list');
      for (const g of carried) sub.append(goalRow(g));
      more.append(sub);
      const li = el('li', 'today-carried-row');
      li.append(more);
      list.append(li);
    }
    // One line, only if the player wished for a look that costs Slime (earned by playing): how far off it is.
    // Never a coin look, and never anything else.
    const wish = signedIn ? closestSlimeWish(wishList(), ownedItems(), account().me?.wallet.slime ?? 0) : null;
    const wishLine = wish
      ? el('p', 'today-wish', `♡ ${wish.toGo > 0 ? t('{name}: {n} Slime to go', { name: t(wish.item.name), n: wish.toGo }) : t('{name}: you have enough Slime to unlock it', { name: t(wish.item.name) })}`)
      : null;
    // Signed in, how it works is one line that opens (the lobby has to fit the screen); signed out, it says why to sign in.
    let foot: HTMLElement;
    if (signedIn) {
      foot = el('details', 'today-how');
      foot.append(
        el('summary', '', t('ⓘ How Slime and stamps work')),
        el('p', 'today-foot account-note', t('Slime is added as you finish each goal. Every {total}th Moss stamp is {slime} Slime, and stamps never reset. Days off cost you nothing.', { total: STAMP_EVERY, slime: STAMP_SLIME })),
      );
    } else {
      foot = el('p', 'today-foot account-note', t('Sign in to collect the Slime and keep your stamps. Without an account this only counts on this device.'));
    }
    const open = box.querySelector('details')?.open ?? !document.documentElement.hasAttribute('data-phone-menu');
    const d = el('details', 'today-details');
    d.open = open;
    d.append(head, list);
    if (wishLine) d.append(wishLine);
    d.append(foot);
    box.replaceChildren(d);
  };
  draw();
  const off = onAccountChange(() => {
    if (!box.isConnected) off();
    else draw();
  });
}

/** After a match: the goals it finished and the stamp it earned, as a block for the results (null when it changed nothing). */
export function payoutBlock(before: TodayShown | undefined, now: TodayShown, signedIn: boolean): HTMLElement | null {
  const was = new Map((before?.goals ?? []).map((g) => [`${g.id}${g.carried ? 'c' : ''}`, g]));
  const finished = now.goals.filter((g) => g.done && !was.get(`${g.id}${g.carried ? 'c' : ''}`)?.done);
  const stamped = now.stamps > (before?.stamps ?? now.stamps);
  if (finished.length === 0 && !stamped) return null;
  const box = el('div', 'gameover-goals');
  box.setAttribute('role', 'status');
  box.append(el('b', '', `⭐ ${t('Today')}`));
  for (const g of finished) box.append(el('span', 'goal-done', signedIn ? `✓ ${goalText(g.id)} · ${t('+{n} Slime', { n: GOAL_SLIME })}` : `✓ ${goalText(g.id)}`));
  if (stamped) {
    const reached = now.stamps % STAMP_EVERY === 0;
    box.append(el('span', 'goal-done', `🌿 ${reached ? t('Moss stamp {n}: {slime} Slime!', { n: now.stamps, slime: STAMP_SLIME }) : t('Moss stamp: {n} more to the next reward', { n: stampsToNext(now.stamps) })}`));
  }
  if (!signedIn) box.append(el('small', '', t('Sign in to collect the Slime and keep your stamps.')));
  return box;
}
