// Renders the printed poster and the Facebook cards from their HTML in store/posters/:
//   store/posters/paramedic-poster.pdf + .png (A4, print it)
//   store/posters/facebook/<card id>.png (1080×1350, one per .card)
// Run: npx tsx scripts/posters.ts
// The QR code on the poster goes to tardigeddon.com/go/poster, which counts the
// scan and sends phones to their app store (server/links.ts, docs/USAGE.md).

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = resolve('store/posters');
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
try {
  // A4 at 96 dpi; twice that for the PNG preview.
  const a4 = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await a4.goto(pathToFileURL(`${dir}/paramedic-poster.html`).href, { waitUntil: 'networkidle' });
  await a4.evaluate(() => document.fonts.ready);
  await a4.pdf({ path: `${dir}/paramedic-poster.pdf`, format: 'A4', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
  await a4.locator('.page').screenshot({ path: `${dir}/paramedic-poster.png` });

  const fb = await browser.newPage({ viewport: { width: 1200, height: 1400 } });
  await fb.goto(pathToFileURL(`${dir}/facebook-cards.html`).href, { waitUntil: 'networkidle' });
  await fb.evaluate(() => document.fonts.ready);
  mkdirSync(`${dir}/facebook`, { recursive: true });
  for (const id of await fb.$$eval('.card', (els) => els.map((e) => e.id))) {
    await fb.locator(`#${id}`).screenshot({ path: `${dir}/facebook/${id}.png` });
  }
  console.log('Rendered the poster and', (await fb.$$('.card')).length, 'Facebook cards into store/posters/');
} finally {
  await browser.close();
}
