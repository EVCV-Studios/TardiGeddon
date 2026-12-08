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
  or uses the wheel, the zoom is theirs for the match. Check on real phones
  that the enemy can still be seen.
- **Faces in the shop** (next; roadmap post `2026-12-08-faces-shop`): a face
  slot like hats and skins, each face with its own five reactions, drawn in
  both the match (`tardiView.ts`) and the menu art (`src/ui/mascot.ts`).
  Strongest first: Derp, Cyclops, Sleepy, Sparkle. Grumpy needs a stronger
  shape (brows get lost at match size). Looks only.
- **New app icon**: concepts B–H were drawn on 8 Dec 2026; the owner still
  has to pick one (D "peek" was suggested). `public/icon.svg`, then
  `node scripts/app-icons.mjs`.

## 2. Aiming with drag (after the characters)

The owner says the aiming system isn't right for drag-to-aim (Settings →
drag out from your tardigrade and let go). Look at how aiming, power and the
aim markers behave when dragging, on phones and with a mouse, and agree
what "right" means with the owner before changing it.
