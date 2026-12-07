// Tardi School, the light part for the menu: the list of lessons, which are
// done, the new lesson offered each new day you play, and the chooser. The
// lessons themselves (maps and steps) are in lessonWorlds.ts and tutorial.ts.
//
// The rules: every lesson is open from the start; a new one is only pointed
// out once a day, waits until you take it, and nothing is lost by skipping
// days. Everything stays on this device.

import { markTutorialSeen, tutorialSeen } from './learn';
import { t } from '../i18n/i18n';
import { tk } from '../i18n/tk';
import { usage } from '../usage/usage';

export const LESSON_IDS = ['first', 'wind', 'cluster', 'punch'] as const;
export type LessonId = (typeof LESSON_IDS)[number];

export const LESSONS: { id: LessonId; icon: string; name: string; blurb: string }[] = [
  { id: 'first', icon: '🎓', name: tk('First lesson'), blurb: tk('The controls, then four big shots.') },
  { id: 'wind', icon: '🎯', name: tk('Wind and homing'), blurb: tk('Shoot through the wind, then send a Homing Spore.') },
  { id: 'cluster', icon: '🟢', name: tk('Clusters and fuses'), blurb: tk('Set the fuse and scatter a whole group.') },
  { id: 'punch', icon: '👊', name: tk('Up close'), blurb: tk('Walk right up and use the Fire Punch.') },
];

export const isLessonId = (s: unknown): s is LessonId => (LESSON_IDS as readonly unknown[]).includes(s);

export interface School {
  done: LessonId[];
  /** The lesson being pointed out, until it's done. */
  offer: LessonId | null;
  /** The day (YYYY-MM-DD, this device's) a lesson was last offered or the first one finished. */
  day: string;
  /** Whether the chooser has been opened since this offer (the dot on the button goes). */
  seen: boolean;
}

const KEY = 'tardigeddon.school';

export const today = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export function loadSchool(): School {
  const empty: School = { done: [], offer: null, day: '', seen: false };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<School> | null;
    if (!s || typeof s !== 'object') return empty;
    return {
      done: Array.isArray(s.done) ? s.done.filter(isLessonId) : [],
      offer: isLessonId(s.offer) ? s.offer : null,
      day: typeof s.day === 'string' ? s.day : '',
      seen: s.seen === true,
    };
  } catch {
    return empty;
  }
}

function saveSchool(s: School): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked */
  }
}

/**
 * What the school looks like on `day`: a new day with no lesson waiting picks
 * the next one not done. (Pure, for the tests.)
 */
export function offerFor(s: School, day: string, started: boolean): School {
  if (!started) return s; // the first lesson has its own nudge
  if (s.offer && !s.done.includes(s.offer)) return s;
  if (s.day === day) return { ...s, offer: null };
  // (Someone who did the old tutorial isn't sent back to the first lesson.)
  const next = LESSON_IDS.find((id) => id !== 'first' && !s.done.includes(id)) ?? null;
  return { ...s, offer: next, day: next ? day : s.day, seen: false };
}

/** Today's school, saving any new offer. */
export function schoolToday(): School {
  const before = loadSchool();
  const after = offerFor(before, today(), tutorialSeen());
  if (JSON.stringify(after) !== JSON.stringify(before)) saveSchool(after);
  return after;
}

/** A lesson was started (so the "new here?" nudge goes, and the first new lesson waits for tomorrow). */
export function noteLessonStarted(id: LessonId): void {
  markTutorialSeen();
  const s = loadSchool();
  if (!s.day) saveSchool({ ...s, day: today() });
  if (id !== 'first') usage('lesson', { lesson: id, step: 'start' });
}

export function markLessonDone(id: LessonId): void {
  const s = loadSchool();
  if (!s.done.includes(id)) s.done.push(id);
  // The next one is pointed out tomorrow, not straight away.
  saveSchool({ ...s, offer: s.offer === id ? null : s.offer, day: today() });
  if (id !== 'first') usage('lesson', { lesson: id, step: 'done' });
}

/** The lesson list, shown over the menu. */
export function chooseLesson(host: HTMLElement, onPick: (id: LessonId) => void): void {
  usage('page', { page: 'school' });
  const school = schoolToday();
  if (school.offer) saveSchool({ ...school, seen: true });
  const overlay = document.createElement('div');
  overlay.className = 'editor-overlay';
  const box = document.createElement('div');
  box.className = 'editor practice-choice school-choice';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('Tardi School'));
  const close = () => overlay.remove();
  overlay.onclick = (e) => {
    if (e.target === overlay) close();
  };
  const h = document.createElement('h2');
  h.className = 'editor-title';
  h.textContent = `🎓 ${t('Tardi School')}`;
  const p = document.createElement('p');
  p.className = 'account-note';
  p.textContent = t('Short lessons, a few minutes each. Take them in any order, as often as you like.');
  const options = LESSONS.map((l) => {
    const b = document.createElement('button');
    b.className = 'practice-option';
    b.dataset.lesson = l.id;
    const name = document.createElement('b');
    name.textContent = `${l.icon} ${t(l.name)}`;
    const tag = school.done.includes(l.id) ? `✓ ${t('Done')}` : school.offer === l.id ? t('New today') : '';
    if (tag) {
      const mark = document.createElement('em');
      mark.className = school.done.includes(l.id) ? 'lesson-done' : 'lesson-new';
      mark.textContent = tag;
      name.append(' ', mark);
    }
    const d = document.createElement('span');
    d.textContent = t(l.blurb);
    b.append(name, d);
    b.onclick = () => {
      overlay.remove();
      onPick(l.id);
    };
    return b;
  });
  const cancel = document.createElement('button');
  cancel.className = 'hud-btn';
  cancel.textContent = t('Cancel');
  cancel.onclick = close;
  box.append(h, p, ...options, cancel);
  overlay.append(box);
  host.append(overlay);
}
