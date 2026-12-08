// The game's easter eggs: what to find, and a riddle for each. Shared by the
// game (ui/eggs.ts keeps which ones this player found) and the website,
// which lists the riddles but never the answers. Finding them is just for
// fun: no coins, Slime or advantage.

export interface Egg {
  id: string;
  /** Shown once found. */
  name: string;
  /** The hint, shown before it's found (and on the website). */
  riddle: string;
  /** For us, never shown: what sets it off and where (the rule is in src/eggRules.ts). */
  how: string;
  /** For us: where we've talked about it in public. Never drop an egg people have heard of. */
  mentioned?: string;
}

/**
 * Every easter egg, in the order they were added. Never take one out or change
 * an id (players' found lists keep them): tests/eggs.test.ts checks each can
 * still be set off. How to add one: docs/EASTER_EGGS.md.
 */
export const EGGS: Egg[] = [
  {
    id: 'duck',
    name: 'Rubber duck',
    riddle: 'Something yellow floats where tardigrades fear to swim. It would like a poke.',
    how: 'One match in DUCK_ODDS (25) a duck bobs on the water (render/weather.ts); tap it.',
  },
  {
    id: 'ufo',
    name: 'Visitors',
    riddle: 'Keep an eye on the sky. If someone drops by, wave (well, tap).',
    how: 'One match in UFO_ODDS (40) a saucer crosses the sky every minute or two; tap it.',
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    riddle: 'When the sun comes out, look up. Not every time, mind.',
    how: 'One sunny match in RAINBOW_ODDS (3) has a rainbow: found when it shows.',
  },
  {
    id: 'swimmer',
    name: 'Doggy paddle',
    riddle: 'Tardigrades can’t swim. Well… hardly ever. Fall in often enough and see.',
    how: 'One fall in the water in SWIM_ODDS (12, sim/world.ts) paddles to shore: the sim’s swim event.',
  },
  {
    id: 'tornado',
    name: 'Twister',
    riddle: 'Once in a great many turns, the wind decides where everyone stands.',
    how: 'The rare tornado (sim/world.ts, TORNADO_ODDS_*; one a match at most): the sim’s tornado event.',
    mentioned: 'Social posts (scripts/social/posts.ts, the Weather post) and the Reddit devlog (store/social/reddit/12-devlog-replays.md).',
  },
  {
    id: 'tickle',
    name: 'Ticklish',
    riddle: 'The tardigrade in the lobby is ticklish. Very ticklish. Ten times ticklish.',
    how: 'Poke the lobby tardigrade TICKLE_POKES (10) times: it flips (ui/menu.ts).',
  },
  {
    id: 'milnesium',
    name: 'Space traveller',
    riddle: 'Name one of your tardigrades after the real one that survived a trip to space.',
    how: 'One of your own tardigrades named Milnesium (any case) when a match starts (match.ts).',
  },
];

export function isEgg(id: string): boolean {
  return EGGS.some((e) => e.id === id);
}
