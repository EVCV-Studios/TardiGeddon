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
- **Faces in the shop** (next; roadmap post `2026-12-08-faces-shop`): a face
  slot like hats and skins, each face with its own five reactions, drawn in
  both the match (`tardiView.ts`) and the menu art (`src/ui/mascot.ts`).
  Strongest first: Derp, Cyclops, Sleepy, Sparkle. Grumpy needs a stronger
  shape (brows get lost at match size). Looks only.
- **Own-goal poses in the shop** (with the faces): the own goal shows our own
  tardi hiding its eyes (`oopsSvg` in `src/ui/mascot.ts`), already in the
  team's colour, hat and skin. Add other own-goal poses to buy (facepalm, hiding
  under a leaf, a tiny white flag...), picked like dances and graves.
- **New app icon**: concepts B–H were drawn on 8 Dec 2026; the owner still
  has to pick one (D "peek" was suggested). `public/icon.svg`, then
  `node scripts/app-icons.mjs`.

## 2. Aiming with drag (after the characters)

The owner says the aiming system isn't right for drag-to-aim (Settings →
drag out from your tardigrade and let go). Look at how aiming, power and the
aim markers behave when dragging, on phones and with a mouse, and agree
what "right" means with the owner before changing it.

## 3. Maps and rotations (after the above)

Revisit the maps, the map styles and how they rotate between matches (which
maps come up, how often, and for which modes). Agree with the owner what
should change before changing it.

## 4. Easter eggs: keep them all, make adding more easy

- First, list every easter egg in the game (the swimming tardi, any others in
  the code) and check each still works. Anything mentioned on social media
  (`docs/social/`, `scripts/social/posts.ts`) must not be lost.
- Then make them data: one place where each egg is described, with a test that
  every listed egg can still be triggered, so a later change can't silently
  remove one, and a new one is a small addition.

## 5. Seasons, holidays and events that switch themselves

The owner wants seasonal looks, holidays and special events to turn on and off
by date with no manual changes. Start from what exists (`src/render/seasons.ts`,
seasonal arenas) and work out a calendar of events (fixed dates, moving ones
like Easter, multi-day events) that the game and website read by themselves,
with tests for the dates. Keep the Terms in mind: nothing time-limited for
money (Terms 5.1.2); seasonal items for Slime or free are fine.
