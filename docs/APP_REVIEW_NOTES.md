# App Review notes (iOS, answer to Guideline 2.1, 20 Nov 2026)

Paste the block below into App Store Connect → the version → App Review
Information → **Notes** (limit 4,000 characters; this is just under). Updated
14 December 2026 for 1.12.2, the first update after 1.0.0. Fill in the demo
account first. A screen recording is only needed if Apple asks for one (shot
list at the end).

---

```
1. PURPOSE AND AUDIENCE
TardiGeddon is a turn-based artillery strategy game starring tardigrades (water bears). Teams take turns aiming and firing over destructible landscapes until one team is left. For players aged 13 and over: short, funny matches against the computer, with friends on one device, or online.

2. HOW TO USE IT
- No login is needed to play. On launch tap Play (or Tutorial for a guided first match). Choose a weapon from the weapon button, drag out from your tardigrade to aim, and let go to throw.
- Online: Play online > Quick play, or create a private room and share its code.
- Accounts are optional; they keep stats, friends and coins across devices. Account > Sign in (email, Sign in with Apple or Google).
- Demo account: [email] / [password] (already holds some coins and items).
- Shop: Shop > Coins buys coin packs through Apple In-App Purchase (sandbox works). Coins buy cosmetic looks only (hats, skins, effects, gravestones, arenas, music, sounds). No gameplay advantage, no random items or loot boxes. Weapons unlock with Slime, earned only by playing, never sold.
- Coins bought on our website or Android app are the same account balance and can be spent here (Guideline 3.1.3(b)); in the iOS app coins are only sold through Apple In-App Purchase, with no links to other ways to pay.
- Supporter pack and Patron pack: one-off cosmetic looks, also Apple In-App Purchase, on sale until 31 January 2027. Restore purchases is in the Shop.
- Delete account: Account > Delete account.
- User content: players choose team and tardigrade names and can make maps. There is no chat. Names are checked for rude or personal words; in online rooms each other player has Report (sent to our support team) and Block (blocked players never join your quick-play games); in a match the Players button offers both.

3. EXTERNAL SERVICES
- Our own game server (hosted on Fly.io) for online matches, accounts, email and the shop; database on Neon (Postgres).
- Better Auth (open-source library on our server) for accounts; Sign in with Apple and Google Sign-In.
- Apple In-App Purchase (StoreKit) for coins, checked and granted by our server; App Store Server Notifications.
- Cloudflare (website hosting; Turnstile bot check only when a signed-in player votes or sends an idea on the Roadmap).
- No ads, no tracking, no AI services.

4. REGIONAL DIFFERENCES
The game works the same everywhere it is offered. Differences are legal only:
- Where the law requires it (Brazil; Texas, Utah, Louisiana), the app reads Apple's Declared Age Range before coin purchases: under-18s see a note, and buying is off until a parent approves.
- Japan: we keep a record of unspent bought coins as Japanese law requires; nothing changes for the player.
- Not offered in Vietnam, China mainland or South Korea (game licences/ratings not yet held).
- Text in English, Spanish, Portuguese (Brazil), German, French and Japanese.

5. REGULATED INDUSTRY / THIRD-PARTY MATERIAL
Not a regulated industry; no gambling. All art, characters, sounds and names are our own; fonts and code libraries are open-source under their licences. Seller: EVCV Limited (England and Wales, 13570383).

6. NEW SINCE 1.0.0
- Player levels, daily goals and Moss stamps are earned by playing, never bought. They pay Slime; levels 10, 20, 30, 40 and 50 also pay a few free coins (confirmed email needed).
- Weekly daily-challenge prizes: free coins for the best scores, based on skill, with no purchase needed. The sponsor is EVCV Limited; Apple is not a sponsor or involved, as the app says beside the prizes (Shop > Free stuff) and Terms 5.15.5.
- Two cosmetic looks can be earned by tapping Share. Nothing is posted for the player, and no rating, review or download is asked for.
- All coins are spent only on cosmetic items. They have no cash value.

Support: support@tardigeddon.com
```

---

## Before resubmitting

- **Demo account:** make a fresh one (email sign-up on the live app), give it a
  few coins and an item, and put its email and password in **both** the Notes
  and the "Sign-in required" fields of App Review Information. Don't reuse a
  password from anywhere else.
- **iOS version:** check it is the latest release on the recording device, and
  write the exact version in the Notes.
- **In-app purchases:** each coin pack in App Store Connect must be "Ready to
  Submit" and attached to this version (In-App Purchases section of the
  version page), with its review screenshot (done in `ff4e775`).
- Check the claims above still match the build you submit (Report/Block
  wording, age check, menu names), and adjust the Notes if a menu is named
  differently.

## Screen recording shot list (about 3–4 minutes)

Record on the iPhone (Control Centre → Screen Recording; turn on the microphone
only if narrating). Start on the Home Screen.

1. Tap the TardiGeddon icon: launch and first screen.
2. Tutorial or Play vs computer: aim, pick a weapon, fire, one or two turns.
3. Account → create an account with email (show the confirmation email
   arriving if quick), then sign out and sign in with the demo account.
   Show the Sign in with Apple button exists.
4. Shop → Coins → buy the smallest pack with a **sandbox** Apple ID (the
   Apple payment sheet shows "[Environment: Sandbox]"); balance goes up.
5. Shop → buy a cosmetic look with coins; show it on your team.
6. Play online → create a room; with a second device (the iPad) joined, show
   ⚑ Report and 🚫 Block on the other player. In the match, tap 👥 and show
   the same.
7. Account → Delete account on the throwaway account made in step 3; show it
   is gone (signed out, sign-in fails).

Trim it in Photos, keep it under ~500 MB, and upload it as an attachment in
the App Review reply (or link it from the Notes: an unlisted video link
works too).
