# Shop rework plan: phone layout, Try on, free stuff (agreed with the owner 8 Dec 2026; release A built)

Three problems: the Shop is hard to use on a phone (the owner's iPhone 14),
the planned **Try on** isn't there, and players can't see **free ways to get
things**. Fits `docs/ENGAGEMENT.md` §11 and §18 (selling is pull, not push; no
ads; no streaks).

## 1. What's wrong today (live site, 844×390 = iPhone 14 landscape)

- **25 category pills in one sideways-scrolling row.** About 6 fit; nothing
  shows there are more. Bundles, Gifts and Get coins sit off-screen at the end.
- **"All" is 212 cards in a 585×239px box.** The list is 9,388px tall, about
  40 screens of scrolling, with only 1–2 rows showing at a time.
- **The Dress-up stage takes a fixed 200px column**, and it scrolls itself
  (407px of content in 314px). So it's scroll inside scroll, side by side.
- On the real phone it's tighter: the notch takes about 47px on one side in
  the app, and in Safari the toolbars take height.
- Picking a card changes the small stage on the left, far from your thumb.
  Easy to miss that anything happened.
- **The free ways exist but the Shop never mentions them.** Invites (100 coins
  each, up to 10 friends a month), levels (free coins at 10/20/30/40/50),
  Today goals, Moss stamps, event hats, creator codes.

## 2. Phone layout (phone menu only; desktop keeps today's layout)

**Shop home** (opens here, instead of a list of 212):
1. Wallet strip at top: 🪙 coins · 🟢 Slime · **Get coins** · **Free stuff**.
2. One "New this week" shelf (one sideways row of cards: the existing feature banner and drop).
3. **Five big group tiles** instead of 25 pills (decided 8 Dec 2026):
   - **Your tardi:** hats, skins, faces
   - **Your shots:** aim, effects, shot trails, ropes, parachutes
   - **Show off:** emotes, dances, confetti, medal frames, name tags, own goals, pops, gravestones
   - **Your world:** arenas, music, sounds, HUD themes
   - **Weapons** (Slime)
4. Bundles shelf, then Gifts.

**Group page:** full width, one scroll area. Small pills only for that
group's kinds (3–8, not 25). Filter chips: *Not owned* (on by default) ·
*Can afford* · *🪙 Coins* · *🟢 Slime*. 3–4 cards a row.

**Item page:** tapping a card opens a full-screen item page (Back returns to
the same spot in the list). Big try-on on the left; name, price, buttons on
the right: **Unlock**, **Try on** (§3), **♡ Wish**, **Gift**. Replaces the
fixed side stage, which frees 200px for the grid.

Keep: no pop-ups, no dots on the Shop (§11), "Fair play" promise (moves to
the Get coins and Free stuff pages), receipts button (in Get coins).

## 3. Try on and wish list (roadmap item `2026-12-07-try-on`)

- **Fitting room:** on the item page, Try on adds the look to your tardi on
  top of what you already wear. Try a hat, then a skin, then a face: the
  tardi wears all three, with the total price and "Unlock all" (or a
  matching bundle if one is cheaper). Nothing is saved until you choose.
- **Moving looks move:** dances, confetti, pops, trails, own goals, ropes and
  parachutes play their animation on the item page, not a still picture.
- **Try in a match** (decided 8 Dec 2026):
  - **Practice:** one practice match wearing the tried looks, as often as you
    like. Never saved. Cosmetics are drawn by `src/render/`, so the sim isn't
    touched.
  - **Online, a few tries ever:** a signed-in player gets **3 online tries,
    ever** (decided 8 Dec 2026). One try = one look worn for one online match,
    seen by everyone in it. The server grants it: `wearableTeam`
    (`server/room.ts`) already swaps looks you don't own for the default, so
    for that match the server adds the tried look to what counts as owned.
    The server counts tries per account (a small table), so reinstalling or a
    second device doesn't reset them.
  - A try is used when the match starts, not when you pick it; a match that
    fails to start gives it back. Nothing selling on the results screen
    (`docs/ENGAGEMENT.md` §11: never after a loss); the look just sits at the
    top of the Shop's item page with "You tried this" next time you open it.
  - Only looks others see count (hats, skins, faces, aim, effects, trails,
    ropes, parachutes, name tags, medal frames, dances, confetti, own goals,
    pops, gravestones). Arenas, music, sounds and HUD themes are only seen by
    you, so practice covers them.
  - Not for weapons (they're Slime, and that's gameplay).
- **Wish list** (decided 8 Dec 2026: up to three): pin up to 3 looks (♡).
  The Today card shows one, the Slime look closest to done, with "1,200
  Slime to go". Coin looks on the list show only inside the Shop (a "Wish
  list" shelf on the Shop home), so it never pushes buying. Saved on the
  account when signed in, else on the device. Pinning a fourth asks which
  one to swap out. This changes `docs/ENGAGEMENT.md` §11 ("pin one").

## 3b. Your style online (owner, 8 Dec 2026: always show it, it sells looks)

Already true today (`server/room.ts`): everyone in an online match sees
every player's 15 team looks (hat, skin, face, aim, effects, dance, grave,
own goal, confetti, pop, parachute, rope, trail, name tag, medal frame),
their emblem and emotes, and the host's arena. Everything a player has
bought shows to everyone. The one check: a paid look the player never bought
(an edited save or modified copy) is swapped for the default before anyone
sees it, so paid looks online are always real and only buying gets them. There is no setting to hide
other players' looks, and there won't be one. Music, sounds and HUD themes
stay personal (they're what *you* hear and press).

What to add, so seeing a look leads to finding it (pull, not push):
- **Tap a player's team** in the online room before the match (and on the
  Stats/friends pages) to see "Their style": each look with its name, and a
  tap opens it on the Shop's item page with Try on.
- **Spotted online shelf** on the Shop home: looks you saw in your last few
  online matches that you don't own yet. Kept on the device only.
- Not on the results screen (`docs/ENGAGEMENT.md` §11: nothing selling after
  a match, never after a loss).
- Online tries (§3) show to everyone too, which is the point of them.

## 4. Free stuff page

**Show what already exists**, with progress:
- Invite friends: your code, Share button, "3 of 10 this month".
- Levels: next free-coin level and how close.
- Today goals and Moss stamps (Slime).
- Event looks on now (from `render/seasons.ts`).
- Creator code box (for new players in their first 7 days).

**New: earn a look by sharing** (§18 decision): two looks ever (one for sharing a match card, one for sharing a best shot), never sold, looks only and no coins (decided 8 Dec 2026),
for tapping Share on your best shot or match card. We reward the tap, since
we can't check a post. Says plainly it's a reward. Nothing personal in the
shared text. Adults only (age check as in `shop/ageSignals.ts`).

*Built (1.9.0):* `src/shop/shareRewards.ts` (the two looks and the age rule),
`server/shareRewards.ts` + `POST /api/share-reward { kind: 'card' | 'shot' }`
(signed in; grants once, as inventory source `share`; the only record is
owning the look), `src/ui/shareReward.ts` (the Free stuff card, the small line
on the results, the reward pop-up). The looks are the Loud-hailer hat
(`hat:loudhailer`, match card) and Flashbulb sights (`aim:flashbulb`, best
shot), both in `PROMO_ITEMS`. The results box has a 📤 Share (match card) and a
🎯 Share best shot (the match's biggest turn, as a message) button. The shared
text names no team or player. Age rule: in the phone apps not offered when the
store's age signal says under 18, a parent hasn't approved, the store wants the
age confirmed, or the answer failed; on the website there is no age signal, so
it's offered to any signed-in account, like buying coins (the sign-up 13+
confirmation is all we have). The age answer never reaches the server, so the
phone app decides whether to ask: a hand-made request from a child's account
would still be granted a hat.

**Decided (8 Dec 2026): no rewards for liking or following us on social media.**
- We can't check that someone liked or followed, so it's honour system.
- Apple's review rules (3.2.2) forbid rewarding players for actions like
  ratings, reviews and "other similar actions", and Meta's rules forbid
  rewarding likes. Google's rules are similar on reviews. An app rejection or
  a page penalty costs more than the follows are worth. (To be checked once
  more against the current rules before anything is built.)
- Instead (decided): a **Follow us** section (§4a), no reward. Run
  giveaways and contests on the social channels themselves (prize looks
  already exist: `PROMO_ITEMS`).

### 4a. Follow us (decided 8 Dec 2026: always there, never rewarded)

One row of icon buttons (Discord, YouTube, TikTok, Bluesky, Reddit, and any
other account in `docs/social/`), each opening the profile outside the game.
- Shown on: the Free stuff page, Settings (an "About and follow us" block),
  and the bottom of News. On the phone home screen only if it fits at normal
  text size (`e2e/phone-menu.spec.ts`).
- The list of links lives in one place (a small `src/social.ts`), so adding
  an account is one line. Never Patreon inside the apps (`docs/PATREON.md` §1).
- No reward, no counter, no "you followed!" message. It's just links.
- Links open in the system browser or the social app, not inside the game.

### 4b. Free coins for challenges (owner's request, 8 Dec 2026)

This changes `docs/ENGAGEMENT.md` §8 ("coins only for rare, one-off
milestones"): challenge prizes become a second, steady but small source of
free coins. Update §8 when this is built.

Rewarding good play with in-game coins is normal and allowed in both stores:
the store bans are on rewarding ratings, reviews, ads and actions outside the
game, not on how well you play. Nobody pays to enter, and the score is skill,
so it isn't gambling. Terms need a short "challenge prizes" clause (owner
approves), next to the contest prize wording.

What the daily challenges (Targets, Rope Race) would pay, every run checked
by the server replaying it, as now:
- **Weekly podium**, per challenge, per week (Monday to Sunday, UTC), best
  single score of the week: 1st 100 coins, 2nd 60, 3rd 40, 4th–10th 20.
  Ties go to whoever set the score first.
- **Everyone can earn some:** a gold medal (a fixed target score) on 5 of the
  7 days in a week pays 20 coins, once a week per challenge.
- Most from challenges in one week: 140 coins a player (podium plus gold week
  on both challenges can't stack past this). That's at most about 560 a
  month, one or two cheap looks, and only for the very best; a regular gold
  player gets about 160 a month. The Shop keeps its point.
- Results and payouts shown on the Free stuff page and the challenge's board;
  a single pop-up the next time the winner opens the game (`ui/rewardPop.ts`).

Guards against farming (free coins can buy gifts, so a second account could
pass coins on):
- Signed in, confirmed email, account at least 7 days old and 10 matches
  played before it can win coins.
- One payout per person per placing; suspicious runs (impossible scores, the
  same device on several podium accounts) held for a look on the Sales page.
- Prize coins are free coins (`grantFreeCoins`, free `coin_lot`), so refunds
  and the Japan rules stay right.
- Children's accounts: same prizes (it's play, not spending), but no public
  name on the board beyond what the board already shows.

Coins from anything new are free coins (`grantFreeCoins`, free `coin_lot`),
so refunds and the Japan rules stay right.

*Built (1.9.0):* the rules are pure and shared (`src/challenge/prizes.ts`:
amounts, week maths, eligibility, ranking, gold, cap, the sanity ceiling;
`tests/challengePrizes.test.ts`), the settling and paying is
`server/challengePrizes.ts` (tables `challenge_week`, one row per week and
challenge, and `challenge_prize`, unique on week, kind, player and reason),
wired in `server/accounts.ts`. The menu side is `ui/challengePrizes.ts` (the
"This week's prizes" card on Free stuff, the winner pop-up's words),
`ui/challenge.ts` (a Today / This week switch on the result's board, with the
coins beside places 1 to 10 and a one-line note) and a "Challenge prizes held"
card on the Sales page. What `GET /api/me` adds: `challengePrizes` (this week
and last week's result) and, once, `challengeNews`. Decisions:
- **When:** a week is settled from Tuesday 00:00 UTC after it ends, not Monday,
  because `acceptableDay` still takes Sunday's run on Monday. Lazily, on the
  first `/api/me`, board or challenge request after that, plus an hourly check
  in the server (no cron). Settling is once only (the `challenge_week` row, an
  advisory lock, and the unique payout row), and the prize and its coins are
  written in one transaction. Weeks before prizes first ran are never paid,
  and at most eight weeks are caught up after a long quiet spell.
- **Gold** is fixed in `prizes.ts` (there were no medals before): Targets 6 or
  more of 8, Rope Race 40 seconds or less. They sit near a good normal-level
  player (the in-game CPU at Normal gets 6 or more targets on about 86% of
  days; on the Rope courses 40 seconds beats the Normal CPU, which takes about
  45, and sits well above the Expert CPU's 22), so gold is a habit to keep, not
  a fluke. Gold counts the
  days of the Monday-to-Sunday week with a gold run, 5 needed.
- **Can't win yet:** such players stay on the board (their rank counts
  everyone) but are skipped for prizes; the next eligible player takes the
  place, so there are always up to ten paid places. The Free stuff card says
  why (email, days to go, matches to go).
- **Sanity ceiling:** a podium score faster than anyone plays by hand is held,
  not paid, until the owner pays or drops it on the Sales page: Targets
  under 3 seconds per target popped (the Expert CPU needs about 7), Rope Race
  under 4 seconds (a flawless run to the finish line on the shortest course takes
  4.6). It is loose
  on purpose. There is no device id, so the same-device check isn't built.
- **Cap:** 140 coins a player a week across both challenges. Podium prizes
  count first, then gold weeks, so the cap cuts the smaller gold prizes first;
  a prize that would pass the cap is paid in part. A held prize counts towards
  the cap, so paying it later can't take a player past it.
- **Ties:** the earlier `at` (when the best score was set) wins, then the
  account id, so settling is repeatable.
- **Told once:** `challenge_prize.told`; the winner's pop-up shows the coins
  and each prize; held prizes aren't said until paid.
- **Children's accounts:** the same, and nothing more is shown: the board names
  are what the board already showed.
- **Stored per account** (for the privacy wording): for each prize a player
  won or was held for, the week, the challenge, why (place or gold week), the
  place, the coins, the score behind it (targets popped and ticks), whether it
  is paid, held or dropped, why it was held, whether they were told, and when.
  Deleting the account deletes these rows. Nothing new is kept for players who
  win nothing; the scores themselves were already kept (`challenge_score`).

## 5. Order of work

| Release | What | Version |
|---|---|---|
| A | Phone layout (§2) + Free stuff page showing what exists (§4 first half) + Follow us (§4a). **Built** (`ui/shop.ts` renderPhoneShop, `ui/freeStuff.ts`, `ui/follow.ts`, `src/social.ts`; test `e2e/shop-phone.spec.ts`) | 1.7.0 |
| B | Try on, fitting room, moving previews, wish list (§3) + Their style and Spotted online (§3b). **Built** (`ui/shop.ts` fitting room, `shop/fitting.ts`, `shop/tryOn.ts`, `account/tryOn.ts`, `ui/theirStyle.ts`, `server/tryOn.ts`; an online try is only used when 2+ humans play, so a CPU match costs none; Their style only in the online room, as friends lists carry no looks) | 1.8.0 |
| C | Earn a look by sharing (§4) + challenge coin prizes (§4b). **Challenge prizes built** (`src/challenge/prizes.ts`, `server/challengePrizes.ts`, `ui/challengePrizes.ts`, the Today / This week board in `ui/challenge.ts`, held prizes on the Sales page; tests `tests/challengePrizes.test.ts`, the prizes test in `tests/accounts.test.ts`, `e2e/shop-phone.spec.ts`); Terms and Privacy wording still the owner's | 1.9.0 |

C needs owner-approved wording first: Terms (5.13-style for sharing, a
challenge prizes clause for §4b), Privacy if share taps are stored, Google Play Data safety and App Store privacy answers.
Each release: News post in all six languages, `ships` its roadmap item,
`e2e/phone-menu.spec.ts` at 844×390 with the notch inset, every language
fitting.

## 6. Owner decisions (all settled 8 Dec 2026)

Settled: like/follow rewards are dropped (§4). The share reward is two looks ever, looks only, no coins (§4). A Follow us section is always shown, never rewarded (§4a). Challenges pay free coins, at the amounts in §4b (approved 8 Dec 2026). Try in a match: practice as often as you like, plus 3 online tries ever, one look each (§3). Wish list: up to three (§3). The five groups in §2 stay as written. Online always shows everyone's style, never hidden (§3b).

