# Easter eggs

Secrets to find, just for fun: no coins, Slime or advantage. Players see a
note when they find one (`🥚 Easter egg: … (n/7)`), the Guide ticks them off
with riddles for the rest, and the website's `/eggs` page lists the riddles
(never the answers).

## Where they live

| File | What |
|---|---|
| `src/eggs.ts` | **The list**: each egg's id, name, riddle (translated), `how` (for us: what sets it off) and `mentioned` (where we've talked about it in public). The website reads it too. |
| `src/eggRules.ts` | **What sets each one off**, as small pure rules (odds, tap areas, which sim event, which name, how many pokes). No DOM or Pixi. |
| `tests/eggs.test.ts` | Sets off every egg the way the game does. Fails if an egg is in the list with no check, if a check stops finding its egg, or if a shipped egg is taken out (`KEEP`). |
| `src/ui/eggs.ts` | Which eggs this player has found (on the device), and the note. |

The game calls the rules where things happen: `render/weather.ts` (duck,
saucer, rainbow), `match.ts` (swimmer and tornado from sim events, the space
traveller from team names), `ui/menu.ts` (tickle).

## The eggs (December 2026)

| Id | Name | How |
|---|---|---|
| `duck` | Rubber duck | One match in 25 a duck bobs on the water; tap it. |
| `ufo` | Visitors | One match in 40 a saucer crosses the sky now and then; tap it. |
| `rainbow` | Rainbow | One sunny match in 3 has a rainbow. |
| `swimmer` | Doggy paddle | One fall into the water in 12, the tardigrade swims to shore (sim). |
| `tornado` | Twister | The rare tornado (sim; once a match at most). **Mentioned in our social posts and the Reddit devlog.** |
| `tickle` | Ticklish | Poke the lobby tardigrade 10 times. |
| `milnesium` | Space traveller | Name one of your tardigrades Milnesium. |

## Rules

- **Never take an egg out or change its id.** Players' found lists keep ids,
  and the count (`n/7`) and the website's riddles go by the list. If one has
  been mentioned anywhere in public (`docs/social/`, `scripts/social/posts.ts`,
  `store/social/`), say so in its `mentioned`.
- Eggs never change the game for money or advantage. Anything in the sim
  (swimming, the tornado) must stay deterministic and fair for everyone.

## Adding an egg

1. Add it to the end of `EGGS` in `src/eggs.ts`: id, name, riddle, `how`.
2. Put what sets it off in `src/eggRules.ts` (a constant for any odds, a small
   function for the rule), and call it where it happens, then `findEgg(id)`.
3. Add its id to `KEEP` and a check to `CHECKS` in `tests/eggs.test.ts`.
4. Translate the name and riddle (`npm run i18n -- missing <lang>`).
5. A News post if you want players to go looking (don't give the answer).

The total in the game and on the website updates by itself.
