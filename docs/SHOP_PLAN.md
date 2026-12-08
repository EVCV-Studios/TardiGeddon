# Shop expansion: make as much as possible a look to unlock

Written 8 Dec 2026, after the owner asked for "as much as possible" to be
upgradable: some free, some for Slime, most for coins. This is the plan to
work through, slot by slot, after the face reactions (PR #122).

## The rules every new item keeps

- **Looks only.** Nothing here changes how a team plays: same size, same
  hit box, same timings. A parachute look falls exactly like the plain one.
- **Coins or Slime, never both**, and Slime is never bought or turned into
  coins either way (`src/shop/catalog.ts`). Weapons stay Slime only.
- **No time-limited items.** Terms 5.1.2 promises no other time-limited
  offers after the Supporter packs. Seasonal looks (see `docs/BACKLOG.md` §5)
  are either free for everyone during the season, or on sale all year.
- **Every slot has a free default**, plus one or two more free ones, so a
  player who never pays still has a choice.
- **Others must see it** wherever we can (that is why people buy). Looks that
  only the owner sees (arena, music, sound, HUD) are priced lower.
- Item ids are `<kind>:<ref>` and never renamed once sold.

## The mix in each slot

| Price | Share | Used for |
|---|---|---|
| Free | 1–3 per slot | the default and a couple of starters |
| Slime (earned by playing) | about 1 in 5 | rewards for playing a lot: one or two per slot |
| Coins | the rest | common 100–300, rare 400–800, epic 1000–1800, legendary 2000–3000 |

Today's shop (hats, skins, aim, fx, dances, graves, arenas, music, sounds)
already follows this; only hats and skins have Slime looks. Add one Slime
look to each of dances, graves and aim markers too.

## New slots, in the order to build them

Everyone sees these in a match, online too, so each goes into the team's
setup like hats and skins (`Team` in the sim, the lobby, the online room's
team data, `isLookId`-style checks on the server for untrusted input).

1. **Faces** (`face`): the face slot already on the roadmap
   (`2026-12-08-faces-shop`). Each face has all five reactions.
   Free: Classic, Sleepy. Slime: Cyclops. Coins: Derp, Sparkle, Grumpy (once
   its brows read at match size), and more later.
2. **Own-goal poses** (`oops`): what fills the screen on an own goal.
   Free: hiding its eyes (today's). Coins: facepalm, hiding under a leaf,
   waving a tiny white flag, "it wasn't me" whistle.
3. **Victory confetti** (`party`): what rains over the screen when the team
   wins (now full screen with a close-up on the dance, so it's worth buying).
   Free: confetti. Slime: bubbles. Coins: moss leaves, stars, fireworks,
   rainbow ribbons, tiny tardis.
4. **Last pop** (`pop`): how a tardi goes when it's knocked out, beside the
   grave. Free: the puff. Coins: a flower, a bubble burst, a little ghost,
   a cartoon "X_X" with stars.
5. **Parachutes** (`chute`): leaf (free), umbrella, balloon bunch, jellyfish,
   paper plane. Same fall speed for all.
6. **Rope** (`rope`): plain (free), spider silk, liquorice, vine, rainbow.
7. **Shot trails** (`trail`): none (free), sparkles, bubbles, smoke rings,
   music notes. Drawn behind the team's shots only.
8. **Name tags** (`tag`): the frame and font of the team's name tags over
   their tardis: plain (free), wood sign, neon, comic speech bubble, gold.
9. **Medal splash** (`splash`): the badge frame round medals and the own-goal
   splash: plain (free), gold rim, stamp, sticker.
10. **Emotes** (`emote`): a quick reaction button in matches (online too) that
    pops a bubble over the team's tardi: free 👍 and 😂; coins for animated
    ones (laugh, cry, salute, "GG"). Limited to one every few seconds.

Only-you looks, cheaper:

11. **HUD themes** (`hud`): the colours and frame of your own buttons and bars.
12. **Aim line** goes with today's `aim` items; no new slot.

## "Upgradable" looks

So a player who likes a look can spend more on it, some coin looks get a
**gold version** sold as its own item once the plain one is owned (an
animated hat, a shimmering skin, a dance with an extra move). They are
separate ids (`hat:crown-gold`), so the server's ownership check stays the
same; the shop shows them under the plain one.

**Team sets** bundle a hat, skin, face, dance and confetti at about 20% off
the parts. They are normal coin items, on sale all year.

## Building it

- One PR per one or two slots, each with its News post and a version bump.
- Each slot: catalog items, the picker in the lobby and shop (like dances and
  graves), drawing in `src/render/` and `src/ui/mascot.ts` for the menu art,
  the team setup for online play, translations, and a sim test that the slot
  changes nothing in the sim's hash.
- Start with Faces and own-goal poses together (they share the face drawing).
