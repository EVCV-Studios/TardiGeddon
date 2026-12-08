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

1. **Faces** (`face`) — built (9 Dec 2026). Each face has all its reactions.
   Free: Classic, Sleepy. Slime: Cyclops. Coins: Derp, Grumpy, Sparkle,
   Cool shades. More later.
2. **Own-goal poses** (`oops`) — built (9 Dec 2026). Free: Can't look.
   Coins: Facepalm, White flag, Hide under a leaf, Wasn't me.
3. **Victory confetti** (`party`) — built (9 Dec 2026; `Hud.celebrate`).
   Free: Confetti. Slime: Bubbles. Coins: Moss leaves, Shooting stars, Hearts,
   Rainbow ribbons, Tiny tardis (the team's own tardi, raining down).
4. **Last pop** (`pop`) — built (9 Dec 2026; `lastPop` in the renderer).
   Free: Puff. Slime: Bubble burst. Coins: Flower burst, Little ghost,
   Seeing stars, Rainbow pop.
5. **Parachutes** (`chute`) — built (9 Dec 2026; `drawChute`). Free: Leaf.
   Slime: Umbrella (team colour). Coins: Dandelion, Balloons, Toadstool,
   Jellyfish. All fall exactly alike.
6. **Rope** (`rope`) — built (9 Dec 2026; `drawRope`). Free: Silk. Slime:
   Slime string. Coins: Vine, Liquorice, Rainbow rope, Gold chain.
7. **Shot trails** (`trail`) — built (9 Dec 2026; `trailBead` in the renderer).
   Free: Team dots. Slime: Bubble trail. Coins: Sparkles, Heart trail, Music
   notes, Rainbow trail, Comet. Shown while Settings → trails is on (default).
8. **Name tags** (`tag`) — built (9 Dec 2026; `drawTag`/`tagText`). Free:
   Plain. Slime: Speech bubble. Coins: Wooden sign, Ribbon, Neon, Gold plate.
   High contrast keeps its own black-edged letters on every plate.
9. **Medal splash** (`splash`) — built (9 Dec 2026; `.splash-<id>` in
   style.css, `SPLASHES` in render/finales.ts). Free: Plain badge. Slime:
   Postage stamp. Coins: Gold rim, Sticker, Comic pow, Neon badge.
10. **Emotes** (`emote`) — built (9 Dec 2026; `render/emotes.ts`,
    `Renderer.emote`, the 😀 tray in the HUD). Not a team look: every owned
    emote is in the tray. Free: 👍 Nice!, 😂 Ha ha!. Slime: 👋 Hello!. Coins:
    GG!, Noooo!, Respect., On fire!, Mind blown!, Bow down! (spinning crown).
    Online the server passes on only known, owned emotes, one per
    `EMOTE_GAP` (4 s); blocked players' emotes are never shown.

Only-you looks, cheaper:

11. **HUD themes** (`hud`) — built (9 Dec 2026; `ui/hudThemes.ts`,
    `Hud.setTheme`, the "HUD themes" CSS block). Kept on the device like music
    and sounds. Free: Paper. Slime: Moss. Coins: Deep sea, Midnight, Candy,
    Arcade, Gold. The timer keeps the turn's team colour.
12. **Aim line** goes with today's `aim` items; no new slot.

## "Upgradable" looks

So a player who likes a look can spend more on it, some coin looks get a
**gold version** sold as its own item once the plain one is owned (an
animated hat, a shimmering skin, a dance with an extra move). They are
separate ids (`hat:crown-gold`), so the server's ownership check stays the
same; the shop shows them under the plain one.

Built (9 Dec 2026) for hats: `GOLD_HATS` in render/hats.ts (ten hats, ids
`gold<hat>`, cast in gold with sparkles, twinkling in matches), sold with
`ShopItem.requires`; the server refuses them until the plain hat is owned,
and they can't be gifted. Other kinds can follow the same pattern.

**Team sets** (built 9 Dec 2026: Party Animal, Haunted, Too Cool, Back to
Nature, Champion; `bundle:*set` in the catalog) bundle a hat, skin, face, dance and confetti at about 20% off
the parts. They are normal coin items, on sale all year.

## Building it

- One PR per one or two slots, each with its News post and a version bump.
- Each slot: catalog items, the picker in the lobby and shop (like dances and
  graves), drawing in `src/render/` and `src/ui/mascot.ts` for the menu art,
  the team setup for online play, translations, and a sim test that the slot
  changes nothing in the sim's hash.
- Start with Faces and own-goal poses together (they share the face drawing).
