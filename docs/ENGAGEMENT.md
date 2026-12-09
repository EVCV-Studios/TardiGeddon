# Coming back: engagement plan (draft)

Reasons to open TardiGeddon again, without turning it into a chore.
Status: **plan**, on the public roadmap; nothing new here is built yet.

## 1. The test every feature must pass

1. **Playing is the reward path.** Everything is earned by playing matches or
   challenges, not by tapping through menus.
2. **Nothing is lost by staying away.** No streaks that reset, no expiring
   earnings, no energy or lives.
3. **Under 10 seconds of admin.** Open → at most one pop-up → Play.
4. **Never ask for money unprompted.**
5. **A child could meet it without being pushed.** (UK Children's Code.)

## 2. What we've already promised

Everything below keeps these, and keeps the essence of the game: a quick,
silly artillery match with friends or the CPU. Nothing here changes how a
match plays, who has which weapons, or who you're matched with.

| Common mobile tactic | Where we've ruled it out |
|---|---|
| Pop-ups selling coins | Terms 5.1.2 ("never ... use pressure to make you buy"); Children's Privacy 3.1.1 (no nudge techniques to spend) |
| Flash sales, countdown offers, rotating daily shop | Terms 5.1.2 (Supporter packs are the only time-limited sale). GAME_PLAN §8.2 still mentions a daily shop: remove it |
| Random chests, spin wheels | Terms 5.0.2: no loot boxes or random paid rewards. Keep free rewards fixed and visible too |
| Watch-an-ad freebies | Terms 5.0.1: no adverts |
| Selling XP, level skips or boosts | Never sell gameplay power; money buys looks only |
| Season pass with a deadline or a paid track | GAME_PLAN §8.1 mentions one: it clashes with Terms 5.1.2, so levels are free and permanent |

## 3. What we have

Two daily challenges with leaderboards (Targets, Rope Race with ghost), Slime
per match (CPU capped at 200 a day), invite rewards, Founder and Early bird
packs, News with an unread dot, seasonal events, drop banners, reward pop-up.

## 4. Release plan

Players' own feedback comes first, then fun, then reasons to return.
Version numbers are suggestions; sizes are rough guesses.

| Release | What | Size | Accounts/server | Legal pages |
|---|---|---|---|---|
| 1.1.0 **See your shots** | Weapon trails, last-shot line, touch aiming (section 5) | Medium | No | No |
| 1.2.0 **Tardi School** | New first lesson, lessons 1 to 3, style cards and tips (sections 5 and 6) | Medium to large | No | No (usage catalogue: check `docs/USAGE.md`) |
| 1.3.0 **One more match** | Medals, rematch, best-of-3, shareable daily result | Medium | No | No |
| 1.4.0 **Levels** | Levels, little incentives, lesson Slime rewards, new Slime looks (sections 7 to 9). **Built so far (shipped as 1.2.0):** XP, levels 1 to 50, Slime and coin rewards, catch-up, Stats pill, lobby chip, results progress, level pop-up. **Not built yet:** level looks and badge, daily-goal incentives, lesson Slime rewards | Large | Yes | Terms 5.0.2 and 5.6.4 and Privacy 2.2 updated; store answers still to check |
| 1.5.0 **Big moments** | Slow motion, shot of the match, more banter | Medium | No | No |
| 1.6.0 **Today** | Today card, Moss stamps, friends board | Large | Yes | Terms 5.6, Privacy |
| 1.7.0 **Solo adventure** | CPU battles and bosses with stars (needs its own design first) | Very large | For saved progress | Check when designed |

Later releases: mastery, rotating mini game, weekend rule, trick shot ladder,
CPU gauntlet, co-op boss, ghost challenge links, couch tournament, tardi
journal, map and scheme swapping, remaining lessons (a few per release).

### Each release is done when
- Sim tests for anything that touches gameplay; soak tests green.
- Text in all six languages; fits a phone (`e2e/phone-menu.spec.ts`).
- Tried on a real iPhone, iPad and Android phone where touch is involved.
- News post, version bump, and its roadmap item marked `ships`.
- Legal pages and store answers updated where the table says so.

### On the public roadmap
Posted as "coming" items in `src/news/news.ts` (ids start `2026-12-06-`):
**Shipped:** See your shots, Medals and rematches. **Now:** Tardi School. **Later:** Player
levels, Daily goals, Solo adventure. Move an item to `now` when work starts;
the update that delivers it says `ships: '<id>'`.

### Check before building
- 1.1.0: how many trails a phone can draw in a cluster or swarm shot without
  slowing; whether the last-shot line makes CPU play too easy.
- 1.4.0: total Slime prices; how many new looks are needed and who draws them;
  free-coin farming; the Digital Fairness Act and Kids Act texts.

## 5. Seeing shots, aiming by touch, and showing what's already there

From player feedback.

### What exists
- A dotted aim guide while charging a throw (short by default, long for homing
  shots or the longer setting, off in the Pro style).
- Drag from your tardigrade to aim, pinch to zoom, tap the map to pick a spot.
- Tap to fire, a slower power bar, and a power bar that goes back down
  (Settings → Game controls).
- Eight game styles, a Customise panel, a map editor, replays and a Guide.

Players aren't finding much of this.

### Weapon trails (have, 1.1.0)
Built in `src/render/trails.ts`; the setting is Settings → Accessibility → Shot
trails. Guns and the Silk Rope fire no projectile, so they leave no trail.

- A trail behind every projectile in flight, with each cluster piece its own.
- Your **last shot stays as a faint line** on your next turn, with a mark where
  it landed, so you can correct your aim.
- Settings: trails on (default), last-shot line only, or off. Pro style hides
  the last-shot line, matching its no-guide rule.
- Drawn by the renderer only, so the simulation and replays don't change.
- Trail looks could later be a cosmetic or level reward. The plain trail and
  last-shot line are free for everyone.

### Touch aiming (have, 1.1.0, except pull back and let go)
Built in `src/render/touchAim.ts` and `src/match.ts`.

- A larger, visible drag handle on your tardigrade, with an arrow while dragging.
- Fine-tune: dragging further from the tardigrade gives finer angle control.
- Angle and last-used power shown by your finger, not hidden under it.
- A marker on the power bar at your last shot's power.
- **Built (1.3.0):** Settings → Game controls → "Drag from your tardigrade": Off, Aim
  (default, as before) or Aim and fire. Aim and fire holds the real charge while you
  drag, capped at the power your finger's distance asks for (full power at about
  38% of the screen's short side); letting go throws, and letting go inside the
  cancel ring (or a cancelled touch) calls it off. Weapons with no charge fire on
  release. The sim is unchanged (it reuses Fire and the `power` command). It opens
  once, by itself, in a first local match. Still needs trying on real phones before
  Aim and fire could be the default.

### Making features obvious
| Where | What |
|---|---|
| First lesson (section 6) | Teaches touch dragging, the aim guide and trails |
| First touch match | One picture tip: "drag from your tardigrade to aim" |
| Aim controls | A small "?" opening the three Game controls switches in place |
| Match setup | Game styles as picture cards with a one-line blurb, replacing the drop-down |
| Customise | Plain groups (Teams, Rules, Weapons, Map), a "changed" summary and Reset |
| Tardi School | Short lessons on game styles, Customise and the map editor |
| Between matches | One dismissible "Did you know?" line, each shown once |
| Guide | A "Ways to play" page with a Try it button for each style |

Tips follow section 11: never mid-aim, never stacked, and all can be turned off.

## 6. Tardi School: a showy tutorial, then more weapon lessons

From player feedback. Today: one tutorial (walk, jump, aim, look, bazooka, air
strike, wind). The game has far more weapons than it teaches.

### The first lesson: show off
About 3 minutes, keeping today's control steps, with staged set pieces so every
shot feels great:
1. **Spore Bazooka:** blow a dummy into the sea.
2. **Pebble Grenade:** a bank shot behind a wall.
3. **Claw Shotgun:** two quick shots, two pops.
4. **Raindrop Strike:** the big finish, with the camera on the whole row.

### Then a new lesson as you keep playing
One weapon or pair, about a minute each, on a purpose-built map.

| # | Lesson |
|---|---|
| 1 | Wind and the Homing Spore |
| 2 | Algae Cluster and fuses |
| 3 | Fire Punch and getting close |
| 4 | Sticky Dynamite: drop and run |
| 5 | Silk Rope (leads into Rope Race) |
| 6 | Teleport and Leaf Parachute |
| 7 | Twig Girder and Earthworm Drill: shaping the ground |
| 8 | Rotifer Roller and Mortar Pod |
| 9 | Hot Sap Bomb, Acid Rain and the other area weapons |
| 10 | The big ones: Holy Water Droplet, Concrete Tun, Microscope Slide Slam |
| 11+ | Season weapons, one each, as a free try-out |

### Rules
- A new lesson is **offered** each new day you play, and waits if you don't
  take it. Days don't need to be in a row.
- Nobody is made to wait: Learn lists every lesson, open from the start, for
  anyone who wants to binge them.
- No account needed; progress is kept on the device (and on the account when
  signed in, if we add it).
- Every lesson can be skipped and replayed.
- Reward (from the levels release): 20 Slime the first time (signed in), checked by replaying the run on
  the server like the daily challenges. Optional gold star for a trick finish.
- A season weapon try-out never unlocks it, never mentions money, and shows its
  Slime price only if the player looks.
- Each lesson is data (map, weapons, steps), so a new weapon ships with one.

### Built so far
The first lesson and lessons 1 to 3 (`src/ui/lessons.ts` the list and the
daily offer, `lessonWorlds.ts` the maps, `tutorial.ts` the steps;
`tests/tutorial.test.ts` plays each one through). It was built before
1.1.0 was released, so it goes out in that version. Still to do: lessons on
styles, Customise and the map editor, lessons 4 onwards, and the
Slime reward. Section 5's style cards, grouped Customise with Reset, "?" firing
controls, lobby tips (`src/ui/tips.ts`) and Ways to play are built too.

### Building it
Start with the new first lesson and lessons 1 to 3. Needs sim tests that each
lesson can be finished, all six languages, touch and keyboard text, phone fit
(`e2e/phone-menu.spec.ts`), new values in the usage catalogue (how far players
get), and a News post and version bump when it ships.

## 7. Levels

One permanent player level, 1 to 50, earned only by playing. It never drops,
expires or resets, and never unlocks weapons or gives an edge.

**XP** (starting numbers, to be tuned)

| For | Online | Against the CPU |
|---|---|---|
| Finishing a match | 100 | 50 |
| Winning | +50 | +25 |
| Each tardigrade popped (up to 8) | +10 | +5 |

A daily challenge run gives 50 once a day. CPU XP is capped at 600 a day,
since the game reports those results itself. A level needs 200 XP at first,
50 more each time, up to 1,000: about 42,200 XP to level 50, or roughly 280
online matches.

**Rewards** (shown ahead on a level track, so players know what's coming)

| Level | Reward | Total over 50 levels |
|---|---|---|
| Every level | 50 Slime | 2,450 Slime |
| 5, 15, 25, 35, 45 | A look only levels give | 5 looks |
| 10 | 25 coins | |
| 20 | 50 coins | |
| 30 | 75 coins | |
| 40 | 100 coins | |
| 50 | 150 coins, a look and a badge by your name | 400 coins |

Existing players get levels from the matches already on their account
(`player_stats`), paid once in a single pop-up.

## 8. Rewards: mostly Slime, a few coins

- **Slime** is the everyday reward: matches, goals, stamps, levels.
- **Coins** only for rare, one-off milestones: levels 10, 20, 30, 40 and 50,
  and later perhaps finishing a full mastery set (and, from 1.9.0, the weekly
  challenge prizes below). Never for daily goals, stamps or opening the game. 400 coins buys roughly one lower-priced look,
  so it's a taste of the Shop and doesn't replace it.
- Coins need a confirmed email, are paid once, and are recorded as free coins
  (`grantFreeCoins`), so refunds and Japan's rules stay right. Free coins can
  buy gifts, so check farming with throwaway accounts before launch.
- **Challenge prizes (1.9.0)** are a second, small, steady source of coins
  (`docs/SHOP_REWORK.md` §4b). Each week (Monday to Sunday, UTC) the best
  single score in each daily challenge, Targets and Rope Race, wins 100 coins
  (1st), 60 (2nd), 40 (3rd) or 20 (4th to 10th); a gold run on 5 of the 7 days
  pays 20 more, once a week per challenge. A player can win at most 140 coins a
  week from challenges. To win a player needs a confirmed email, an account
  at least 7 days old and 10 matches played; others stay on the boards but the
  place goes to the next player down. Paid as free coins on the Tuesday after
  the week ends, once, with a single pop-up the next time they open the game;
  scores too fast to be played by hand wait for the owner on the Sales page.

## 9. Little incentives

Small, positive, and never a penalty for missing them:

- **First match of the day:** +50 XP.
- **First win of the day:** +30 Slime.
- **Play with a friend:** +25% XP in a private room with an account on your
  friends list.
- **Try something:** +50 XP the first time you pop a tardigrade with each weapon.
- **Good sport:** finishing a lost online match still pays, with a kind word.
- **Rested:** after 3 or more days away, the next 3 matches give double XP.
  No "we miss you" messages.
- **Results screen:** XP bar filling, and "2 matches to your next reward".
  The Play again button is never delayed by it.

## 10. Today, stamps and variety

### Today card
- **Today card** in the lobby: 3 small goals ("pop 3 with the bazooka",
  "finish a match", "play today's challenge"). One card, no separate page.
  Doable in one or two matches.
- Rewards are **paid automatically** at the end of the match and shown on the
  results screen. No claim buttons.
- Unfinished goals carry over until there are 6, so a weekend player misses little.
- One free swap a day. No goal that rewards bad play (damaging yourself, quitting).
- CPU matches count, so offline-first and shy players aren't excluded.

### Built so far (1.4.0)
- Today card in the lobby (`src/ui/today.ts`): three goals a day, the same for everyone,
  picked from the date (`src/shop/goals.ts`). 20 Slime each, paid by the server at the end
  of a match (`server/goals.ts`) and shown on the results screen. Carry-over up to 6 open.
- Moss stamps: one for each day a match is finished; every 7th pays 150 Slime. Never reset.
- Pays Slime only (never coins), never sold. Signed out, goals count on the device with no payout.
- Not built yet: the free daily swap, mastery, rotating mini game, weekend rule, friends board.
- Legal pages updated and approved by the owner (Terms 5.6.5, Privacy, Cookie Policy, 1.4.1).
  Goal records are deleted after 30 days (`purgeGoals`); the stamp count stays.

### Stamps and mastery
- **Moss stamps:** one stamp for each day you finish a match. Every 7th stamp
  gives a fixed, visible reward. Stamps never reset.
- **Mastery:** permanent goals per weapon and mode, paying badges and a few
  earn-only looks.

### Variety
- **Rotating mini game:** a third daily slot cycling through new sim puzzles
  (trick shot, jetpack landing, mine clearing). Server replays the run, as now.
- **Weekend rule:** a silly scheme in quick play (low gravity, all bats). It
  repeats, so it isn't a one-time thing.
- **Friends board** for the daily challenges.

### Later, maybe
Opt-in phone notifications: off by default, asked only after the player turns
them on in Settings, at most 2 a week, only "your friend challenged you" or
"a new event started". Needs privacy and store answers updating first.

## 11. Dots, pop-ups and selling

**Dots**
- Only for something new that is the player's: a gift, a prize, a friend
  request, unread News.
- Never on the Shop or Get coins.
- One tap deep. Opening the page clears it. No dots inside dots.

**Pop-ups**
- At most one on opening; others merge into it or wait in the lobby card.
- Never during a match, never between "Play again" and the next match.
- Gifts and prizes keep their own moment, since they're rare.

**Selling (pull, not push)**
- A "Try on" preview of any look on your own tardigrade.
- Pin up to three wished-for items (owner, 8 Dec 2026; built in 1.8.0); the Today
  card shows Slime progress to one of them (Slime items only). Coin looks on the
  wish list show only inside the Shop.
- New looks: the existing closable drop banner, once.
- Coin packs appear only when the player opens the Shop or taps an item they
  can't afford. Never after a loss.

## 12. Slime budget

Today: 8 weapons cost 8,600 Slime and 7 Slime looks 2,950 (about 11,550; the
count covers single-line catalogue entries, so check before tuning). The CPU
cap alone gets there in about 58 maxed days.

Proposed extra: Today goals about 60 a day, each 7th stamp about 150, first win
30, so about 110 a day for a daily player, plus 2,450 from levels over the long
run. That shortens unlocking a lot, so add Slime looks (a steady supply of
things to want) before or with the levels release.

## 13. Building notes

- Server decides and grants (like `server/rewards.ts`); one row per user per
  day, safe to run twice.
- CPU results are reported by the game, so keep rewards small and capped.
- Signed-out players: show goals, ask for sign-in only at the reward.
- Accounts are 13+, so under-13s see none of the rewards: keep them cosmetic
  and non-essential.
- All text through `t()`, six languages; fits a phone screen
  (`e2e/phone-menu.spec.ts`); sim test for new mini games.
- Update Terms 5.0.2 (coins can also be free level rewards), 5.6 (how Slime and
  XP are earned), Privacy Policy and store answers.

## 14. How we'll know it isn't hurting

Using anonymous daily totals only (`docs/USAGE.md`; new events must come from
the fixed list, with no per-player tracking):
- Matches per open should hold or rise. If opens rise and matches don't, it's admin.
- Match length and quit rate shouldn't worsen (goal-chasing spoils matches).
- Share of Today goals completed; very low means too hard or ignored.
- Player complaints and Roadmap ideas.

Retention by cohort can't be measured without IDs, and we shouldn't add them.

## 15. Research and the fun layer (Dec 2026)

### Findings

| Finding | Source | Strength | For us |
|---|---|---|---|
| Feeling skilled (competence), free to choose (autonomy) and connected (relatedness) each predict enjoyment and wanting to play again | [Ryan, Rigby & Przybylski 2006](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf) | Peer reviewed; short-term, not months of retention | Judge each idea by which of the three it feeds |
| Competition can feed or frustrate those needs, depending on design | [2025 review](https://pmc.ncbi.nlm.nih.gov/articles/PMC12412733/) | Review | Friends boards and rematches over public shaming |
| Extra feedback ("juice") makes actions feel significant, but too much hides what matters | [Juice study](https://arxiv.org/pdf/2011.09201) | Research paper | Spend it on big moments; respect Calmer effects |
| Wordle's spoiler-free result grid was a major driver of its spread | [Smithsonian](https://www.smithsonianmag.com/smart-news/heres-why-the-word-game-wordle-went-viral-180979439/) | Journalism | Shareable daily challenge results |
| UK: don't nudge children into giving data or weakening privacy; do nudge towards things like breaks | [ICO standard 13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/) | Official guidance | Easy stopping points; no guilt |
| EU Digital Fairness Act, proposed 11 Nov 2026, not law: would restrict loot boxes and pay-to-progress pressure for children, and reportedly treats streak mechanics differently for children and adults | [Euronews](https://www.euronews.com/2026/11/11/eu-targets-subscription-traps-addictive-design-and-hidden-fees-with-new-digital-rules) | News report; proposal text not read | No streaks, as planned. Read the text before launch of levels, including its virtual currency rules and the separate Kids Act |

Retention percentages published by vendors were found too, but aren't audited,
so no targets are based on them.

### The aim

Hours spent because the next match sounds fun, not because leaving costs
something. Same tests as section 1; compulsion designs are also where the law
is heading against games children play.

### The fun layer (ideas, effort is a rough guess)

**Moments in a match** (competence)
| Idea | Effort |
|---|---|
| Medals called out as they happen: Long shot, Double pop, Into the drink, Own goal | Small |
| Brief slow-motion and camera push on a match-winning hit (render only; skippable, off with Calmer effects) | Medium |
| Shot of the match replayed on the results screen, from the saved input frames | Medium |
| Wider banter: tardigrades gloat, sulk, hold grudges | Small |

**Built (1.1.0):** medals (`src/stats/medals.ts`; nothing stored, no rewards),
Rematch, best of 3 (`src/stats/series.ts`; also the online host's Rematch on
the results, but no online series) and the spoiler-free daily share. Not built:
slow motion, shot of the match beyond the existing winning shot, wider banter,
"Surprise me" and "one thing gained" on the results.

**One more match** (autonomy)
| Idea | Effort |
|---|---|
| Instant rematch with the same settings, and an optional best-of-3 with a series score | Small |
| "Surprise me": random map, scheme and style | Small |
| Results screen shows one thing gained and one thing close | Small |

**Long sessions** (competence)
| Idea | Effort |
|---|---|
| Solo adventure: a map of CPU battles and bosses, 3 stars each. The biggest source of hours | Large |
| Trick shot puzzle ladder, server-checked like the daily challenges | Medium |
| CPU gauntlet: keep your team's health between rounds, how far can you get | Medium |
| Co-op against a giant boss | Large |

**Together** (relatedness)
| Idea | Effort |
|---|---|
| Spoiler-free daily result to share (emoji row plus link) | Small |
| "Beat my run" link: race a friend's ghost | Medium |
| Friends board, and a head-to-head record per friend | Small to medium |
| Couch tournament bracket for hotseat | Medium |

**Toys and collecting**
| Idea | Effort |
|---|---|
| Lobby tardigrade reacts to pokes, new hats and your last result | Small |
| Tardi journal: discoveries, medals and eggs in one book | Medium |
| Swap maps and schemes by code or file, still with no public gallery | Small to medium |

**Looking after players:** after a long unbroken session, one friendly,
dismissible "water break" line between matches.

## 16. Decisions

Settled: levels; rewards mostly Slime, with coins for certain milestones; no
adverts and the other promises in section 2 stay.

Still open:
1. Are goals in online matches shared with the room (visible) or private (recommended)?
2. Phone notifications at all?
3. Is a player's level shown to opponents (recommended: yes, a small number)?
4. Release order in section 4: levels sooner, or players' feedback first (recommended)?

## 17. What the first weeks of numbers say (30 days to 6 Dec 2026)

Anonymous daily totals from the Sales page (`docs/USAGE.md`). **Small and
noisy**: about 250 opens in 30 days (36 on launch day, 47 on 6 Dec), counted
as opens not people, and the owner's own testing is in there. Read them as
pointers, not proof.

| What | Number | Reading |
|---|---|---|
| Visits | 343; 26% under 10 s, 60% under a minute, 10% over 5 min | Most people look and leave |
| CPU matches that ended in a result | 16 of 92 (the rest left part-way) | The biggest drop-off: people quit the first match |
| Tutorial | 48 started, 1 reached "done" (steps walk 8, aim 7, fire 4) | The first lesson loses people at once; the new Tardi School first lesson is the fix |
| Weapons fired | Spore Bazooka 218 of 418 | People never leave the default weapon |
| Pages | lobby 330, shop 266, account 184, online 78, news 49 | Shop and Account get more visits than playing a mode |
| Coins | 152 taps on Get coins, 8 checkouts started, 4 coin packs | Interest in the Shop is real; buying is rare at this size |
| Friends loop | 11 private rooms made, 8 joined, 6 rematches | Playing with friends works when it happens |
| Quick play | 5 waits (3 filled by the CPU) | Too small to say; an empty lobby is the risk |
| Platforms | Android 135, web 68, iOS 44; 206 phone visits of 247 | Phones first |
| Errors | 177 counted (CPU 64, tutorial 38, practice 24, targets 20) | Look into this first: more errors than matches finished |
| Language | 236 English, 6 German, 5 French | Translations are not yet pulling people in |
| Posters and links | 29 clicks (22 from posters) | Posters work a little; the numbers are tiny |

**What to do about it, in order**
1. Look into the match errors (`where=cpu`, `tutorial`) before anything else.
2. Make the first match land: ship the new first lesson, and nudge a first
   match toward a second weapon.
3. Give people a reason to finish a match: medals, rematch (shipped),
   Today goals, results-screen "close to your next reward".
4. Grow what works: friends rooms, share-your-shot, the weekend rule.

## 18. Decisions after the numbers (Dec 2026)

- **No streaks.** Back to section 1: nothing is lost by staying away. Moss
  stamps (never reset) and the Today card stay.
- **Selling stays pull, not push** (section 11), plus **Try on and a wish
  list**. No ads, no countdown offers, no random paid rewards.
- **Earn a look by sharing**, one or two ever, never sold: reward the tap on
  Share (not a post we can't check), never a rating or review (Apple and
  Google forbid that), adults only, nothing personal in the shared text, and
  say plainly it's a reward. Needs Terms 5.13-style wording first.
- **Roadmap options for voting** (all "coming" posts, `2026-12-07-*`):
  Next: Share your best shot, Weekend rule, Try on and wish list. Later:
  Tardi journal, Friends board, Trick shot ladder, Couch tournament, Co-op
  boss. Daily goals and Solo adventure were already there.
- **Not on the roadmap yet** (still ideas): earn-a-look for sharing, rotating
  mini game, CPU gauntlet, beat-my-ghost links, map and scheme swapping,
  opt-in notifications (decision 2 in section 16 stays open).
