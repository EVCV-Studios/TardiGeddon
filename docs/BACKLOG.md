# Backlog

Work the owner has asked for that is waiting its turn, in order. Players
see the public roadmap in News (`docs/ROADMAP.md`); this list is for us.
Take an item off when its pull request is merged.

## 1. Characters (now)

- **Face reactions** (1.5.0): squint when aiming, spirals when hit, panic
  when flying, beaming when winning, blinking. `drawFace` in
  `src/render/tardiView.ts`, picked by `reactionFor` in `src/render/renderer.ts`.
- **Phone zoom, keep tuning until the owner is happy.** A match starts a
  little closer on short screens (`baseZoom` in `src/render/cameraMotion.ts`),
  and each turn the camera zooms out just enough to show the nearest enemy,
  down to 60% of that (`framingZoom` in the renderer). Once the player pinches
  or uses the wheel, the zoom is theirs for the match. While shots or knocked
  tardis are in the air the camera widens to keep them in view (`widen`, to
  half the zoom at most), then the hit close-up (`closeUp`) and back. Check on
  real phones that the enemy and the action can still be seen.
- **Own goal** is a big moment: our tardi hiding its eyes in a splash in the
  middle (`Hud.splash`) and the shooter's embarrassed face (`oops`).
- **The shop expansion** (as much as possible a look to unlock; free, Slime
  and mostly coins): the plan, slot by slot, is in `docs/SHOP_PLAN.md`.
- **Faces and own-goal poses in the shop**: built 9 Dec 2026 (News
  `2026-12-09-faces-own-goals`). Faces (`render/faces.ts`, drawn by `drawFace`
  in `tardiView.ts` and `faceSvg` in `ui/mascot.ts`): Classic and Sleepy free,
  Cyclops for Slime, Derp, Grumpy, Sparkle and Cool shades for coins.
  Own-goal poses (`oopsSvg`): Can't look free; Facepalm, White flag, Hide
  under a leaf and Wasn't me for coins. Check them on a real phone.
- **New app icon**: D "peek" chosen and made the icon on 9 Dec 2026
  (`public/icon.svg`; concepts kept in `store/icon-concepts/`). Check it on the
  owner's phones once the store builds are in.

## 2. Aiming with drag (after the characters)

The owner says the aiming system isn't right for drag-to-aim (Settings →
drag out from your tardigrade and let go). Look at how aiming, power and the
aim markers behave when dragging, on phones and with a mouse, and agree
what "right" means with the owner before changing it.

Agreed and built 13 Dec 2026 (News `2026-12-13-drag-to-throw`): "right" is the
flight drawn as dots while you drag, and the throw going when you let go. Why it
kept looking broken:
- The default was "Aim", which never throws, and drew a straight line until the
  team had thrown once. The default is now "Aim and fire". A saved `'aim'` was
  the old default, so it becomes `'fire'`; choosing Aim is now saved as `'point'`.
- Signed out, the choice was forgotten when the game closed (session storage).
  It's now kept on the device (`tardigeddon.dragMode`).
- A quick flick threw at whatever had charged so far, not the power shown. Fire
  now stays held until the charge gets there (`InputCollector.dragLetGo`).
- The first lesson has a drag step, with an example and the setting on its card.

## 3. Maps and rotations (after the above)

Revisit the maps, the map styles and how they rotate between matches (which
maps come up, how often, and for which modes). Agree with the owner what
should change before changing it.

Agreed 8 Dec 2026 and built (News `2026-12-09-map-rotation`):
- Four new map styles (`LAND` in `src/sim/terrain/generate.ts`): Volcano,
  Terraces, Bridges, Crater. A world with the map left random still picks from
  the first seven by its seed (`randomMapStyle`), so old replays don't change.
- `src/maps/rotation.ts`: a map of the week (`FEATURE_ORDER`, Mondays UTC,
  about one random match in four), and a no-repeat deck for the rest (every
  map before any comes back, never twice running). Local matches keep the deck
  on the device (`match.ts`); online rooms and Quick match use the server's
  (`server/room.ts`); the chosen map goes into the rules, so replays and
  lockstep stay exact. The Daily challenge uses the map of the week from
  14 Dec 2026 (`dailyMap`). The lobby shows it under Today.
- New maps go at the end of `MAP_STYLES` and `FEATURE_ORDER`; never reorder.

## 4. Easter eggs: keep them all, make adding more easy

- First, list every easter egg in the game (the swimming tardi, any others in
  the code) and check each still works. Anything mentioned on social media
  (`docs/social/`, `scripts/social/posts.ts`) must not be lost.
- Then make them data: one place where each egg is described, with a test that
  every listed egg can still be triggered, so a later change can't silently
  remove one, and a new one is a small addition.

Done 8 Dec 2026: all seven eggs listed and checked (`docs/EASTER_EGGS.md`);
only the tornado is mentioned on social media. Triggers moved into
`src/eggRules.ts`, one test per egg in `tests/eggs.test.ts`, shipped ids kept
by `KEEP`.

## 5. Seasons, holidays and events that switch themselves

The owner wants seasonal looks, holidays and special events to turn on and off
by date with no manual changes. Start from what exists (`src/render/seasons.ts`,
seasonal arenas) and work out a calendar of events (fixed dates, moving ones
like Easter, multi-day events) that the game and website read by themselves,
with tests for the dates. Keep the Terms in mind: nothing time-limited for
money (Terms 5.1.2); seasonal items for Slime or free are fine.

Done 8 Dec 2026: the calendar is `src/render/seasons.ts` (fixed dates, Easter
by sum, Lunar New Year from a table to 2045), with three new events (Spring egg
hunt, Lunar New Year, birthday). Every event: its world, double Slime, a free
hat kept for finishing a match, and the Daily challenge in its world. Website:
an "On now" strip on the home page and `/events`. How it all fits: `docs/SEASONS.md`.
