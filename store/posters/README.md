# Posters and Facebook cards

| File | What |
|---|---|
| `paramedic-poster.html` → `.pdf` / `.png` | The A4 "Bored waiting to offload?" poster for the ED corridor. Print the PDF. |
| `campus-poster.html` → `.pdf` / `.png` | The A4 "Procrastinate properly." poster for universities, colleges and libraries, with tear-off strips. Print the PDF. |
| `facebook-cards.html` → `facebook/*.png` | Eleven 1080×1350 cards for Facebook groups: 1–5 for paramedics and shift workers, 6–10 for everyone else, 11 to find creators (YouTubers, streamers) for creator codes. |
| `CAPTIONS.md` | What to write with each card, and how to post in groups. |
| `qr-poster.svg`, `qr-campus.svg` | The posters' QR codes: `https://tardigeddon.com/go/poster` and `/go/campus` (the campus tear-offs print `/go/campus` too). |

Change the HTML, then render everything again:

```
npx tsx scripts/posters.ts
```

## Counting scans and taps

The paramedic poster's QR code goes to `tardigeddon.com/go/poster`, the campus
poster's to `tardigeddon.com/go/campus`, and the Facebook
captions link to `tardigeddon.com/go/facebook`. The game server counts each
one (Sales page → "Posters and links") and sends iPhones to the App Store,
Android phones to Google Play and computers to the website. Downloads that
followed show in Play Console (acquisition reports, UTM source `poster`,
`campus` or `facebook`) and in App Store Connect (App Analytics → Campaigns, once
`APP_STORE_PROVIDER_TOKEN` in `src/apps.ts` is set). How it works:
`server/links.ts`, `docs/USAGE.md`.

For a new poster or a new place to post, add its name to `USAGE_LINKS` in
`src/usage/catalog.ts` (and `LINK_NAMES` in `src/ui/usageReport.ts`), then
make its QR code for `https://tardigeddon.com/go/<name>`. An unknown name still
works, but goes to the website and isn't counted.
