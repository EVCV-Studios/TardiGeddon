// "On now": a strip on the home page while a seasonal event runs
// (src/render/seasons.ts). Worked out in the visitor's browser, so the built
// HTML (made on another day) never shows a stale event.

import { useEffect, useState } from 'react';
import { seasonsOn, type SeasonOn } from '../../../src/render/seasons';
import { HATS } from '../../../src/render/hats';
import { Link } from '../router';
import { PLAY_URL } from '../config';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "3 Dec" from YYYY-MM-DD. */
export function shortDay(day: string): string {
  const [, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export const hatName = (id: string) => HATS.find((h) => h.id === id)?.name ?? id;

export function EventBanner() {
  const [on, setOn] = useState<SeasonOn[]>([]);
  useEffect(() => setOn(seasonsOn()), []);
  if (on.length === 0) return null;
  const [first, ...more] = on;
  const s = first.season;
  return (
    <aside className="event-banner paper" aria-label="Event on now">
      <span className="event-banner-emoji" aria-hidden="true">
        {s.emoji}
      </span>
      <p>
        <strong>On now: {s.name}</strong>, until {shortDay(first.to)}
        {more.length ? <> (and {more.map((x) => x.season.name).join(', ')})</> : null}. Double Slime for signed-in online matches, an event
        world, and a free {hatName(s.hat)} hat to keep when you finish a match. <Link to="/events">All events</Link>
      </p>
      <a className="btn btn-play btn-small" href={PLAY_URL}>
        Play
      </a>
    </aside>
  );
}
