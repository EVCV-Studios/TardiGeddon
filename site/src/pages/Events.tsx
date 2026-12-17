// The seasonal events calendar (src/render/seasons.ts): what each event
// brings and when it runs. The built HTML says when each one comes round
// (every year, the Easter weekend, ...); the visitor's browser adds the next
// dates and which are on now, so the page never goes stale between builds.

import { useEffect, useState } from 'react';
import { SEASONS, upcomingSeasons, seasonsOn, type Season, type SeasonOn } from '../../../src/render/seasons';
import { ARENAS } from '../../../src/render/arenas';
import { hatSvg } from '../../../src/render/hats';
import { PLAY_URL } from '../config';
import { hatName, shortDay } from '../components/EventBanner';

/** When an event comes round, in words. */
function rule(s: Season): string {
  const w = s.when;
  if ('easter' in w) return 'Every Easter weekend, Friday to Monday';
  if ('lunar' in w) return 'Every Lunar New Year, from its eve for a week';
  const { from, to } = w.fixed;
  const day = (m: number, d: number) => shortDay(`2000-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  return `Every year, ${day(from[0], from[1])} – ${day(to[0], to[1])}`;
}

function HatPicture({ hat }: { hat: string }) {
  return (
    <svg className="event-hat" viewBox="0 0 120 110" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<circle cx="60" cy="82" r="26" fill="#d8c8a8" stroke="#2b1b24" stroke-width="5"/>${hatSvg(hat, 0x3a7be0, 60, 56, 26)}` }} />
  );
}

export function Events() {
  // Filled in the browser: the next dates, and which are on today.
  const [next, setNext] = useState<SeasonOn[] | null>(null);
  const [on, setOn] = useState<string[]>([]);
  useEffect(() => {
    setNext(upcomingSeasons());
    setOn(seasonsOn().map((x) => x.season.id));
  }, []);
  const order = next ? next.map((x) => x.season) : SEASONS;
  return (
    <div className="page page-wide events-page">
      <h1 className="display section-title">Seasonal events</h1>
      <p className="lead">
        TardiGeddon has {SEASONS.length} events through the year, and they start by themselves. During every one: double
        Slime when you play online while signed in, the event’s own world to play in, and a free hat that’s yours to keep once you finish a match.
        Event hats are never sold.
      </p>
      <ol className="event-list">
        {order.map((s) => {
          const dates = next?.find((x) => x.season.id === s.id);
          const live = on.includes(s.id);
          const world = ARENAS.find((a) => a.id === s.arena);
          return (
            <li key={s.id} className={'paper event-card' + (live ? ' live' : '')}>
              <HatPicture hat={s.hat} />
              <div>
                <h2>
                  <span aria-hidden="true">{s.emoji}</span> {s.name}
                  {live ? <span className="event-live">On now</span> : null}
                </h2>
                <p className="event-when">
                  {dates ? (
                    <>
                      {live ? 'Until' : 'Next:'} {live ? shortDay(dates.to) : `${shortDay(dates.from)} – ${shortDay(dates.to)} ${dates.to.slice(0, 4)}`}
                      <span className="event-rule"> · {rule(s)}</span>
                    </>
                  ) : (
                    rule(s)
                  )}
                </p>
                <p>
                  World: <strong>{world?.name}</strong>. Hat: <strong>{hatName(s.hat)}</strong>.
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <p>
        <a className="btn btn-play" href={PLAY_URL}>
          Play now
        </a>
      </p>
    </div>
  );
}
