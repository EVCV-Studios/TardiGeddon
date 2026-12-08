# Seasonal events

Events switch themselves on and off by date. Nobody needs to do anything for
one to start, except keep the Lunar New Year table filled in (below).

## Where things are

- **The calendar:** `src/render/seasons.ts`. `SEASONS` lists every event: its
  name, emoji, when it runs, its world (`render/arenas.ts`, with `season` set)
  and its hat (`render/hats.ts`). Dates are UTC days.
  - `fixed`: the same dates every year (may wrap over New Year).
  - `easter`: days around Easter Sunday (worked out by `easterSunday`).
  - `lunar`: days around Lunar New Year, from `LUNAR_NEW_YEAR` (a table, to
    2045). `tests/seasons.test.ts` fails three years before it runs out: add
    the next years then.
- When two events overlap (the egg hunt inside spring blossom), both count; the
  shorter one is what the lobby and the menu's sky show.

## What an event gives

- **Its world**, free while it runs (`seasonArenaOpen`), and half of random
  matches use it. The Daily challenge is played in it (`challenge/daily.ts`).
- **Double Slime** for every match (`slimeMultiplier`, applied in
  `earnSlime` in `server/store.ts`, the CPU day's cap doubled too).
- **A free hat** for finishing a match during it, never sold (`PROMO_ITEMS` in
  `src/shop/catalog.ts`). The server gives it to accounts after CPU and online
  matches (`grantEventHats`, inventory source `event`); every device also keeps
  it locally (`keepEventHats` in `src/account/session.ts`, key
  `tardigeddon.eventItems`), which covers signed-out and hot-seat play.
- **The menu's sky** (`ui/seasonSky.ts`) and the lobby's line and banner
  (`ui/menu.ts`, `ui/drops.ts`).
- During the **Spring egg hunt** the scenery eggs come up `EGG_HUNT_BOOST`
  times as often (`src/eggRules.ts`).

## The website

`site/src/components/EventBanner.tsx` (the home page's "On now" strip) and
`site/src/pages/Events.tsx` (`/events`). Both work the dates out in the
visitor's browser, so a page built on another day is never out of date.

## Adding an event

1. Add it to `SEASONS` (an id, name, emoji, `when`, world and hat).
2. Add its world to `ARENAS` with `season: '<id>'`, its hat to `HATS`, and the
   hat's never-sold item to `PROMO_ITEMS`.
3. Give `ui/seasonSky.ts` something to drift across the sky.
4. Translate the new names (`npm run i18n -- missing <lang>`), and add a News post.

Keep the Terms in mind: nothing time-limited is sold for money (Terms 5.1.2).
Event items are free.
