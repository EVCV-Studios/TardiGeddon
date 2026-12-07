// Posters for sharing the Launch Giveaway in groups, stories and on noticeboards:
// store/social/giveaway/promo/*.png, and the A4 flyer's PDF.
// Run: npx tsx scripts/giveaway-posters.ts
// The facts are only those in site/legal/launch-giveaway-rules.md; no urgency
// words and never "share or tag to enter". The QR code (qr-giveaway.svg) opens
// https://tardigeddon.com/giveaway.

import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BLUE, GOLD, GREEN, LOOK_CSS, RED, ground, lookPanel, page, publicPic, root, shot, tardi } from './social-art';

const dir = join(root, 'store', 'social', 'giveaway', 'promo');
const qr = readFileSync(join(root, 'store', 'social', 'giveaway', 'qr-giveaway.svg'), 'utf8');
const URL_TEXT = 'tardigeddon.com/giveaway';
const SMALL = 'No purchase needed. Ages 13+ (under 18s with a parent’s OK). Closes 31 January 2027, 23:59 UK time. Not open in Quebec, Italy, Brazil or Vietnam. Prizes are cosmetic game looks, not cash. Rules at the link.';

const CSS = `<style>${LOOK_CSS}
.abs { position:absolute; left:60px; right:60px; text-align:center; }
.cream { background:#fff8ec; border:6px solid #2b1b24; border-radius:30px; box-shadow:0 10px 0 #2b1b24; }
.pill { display:inline-block; background:#e04848; color:#fff8ec; border:6px solid #2b1b24; border-radius:999px; box-shadow:0 8px 0 #2b1b24; padding:8px 40px; font-family:'Luckiest Guy'; letter-spacing:.02em; }
.tier { display:flex; align-items:center; gap:24px; text-align:left; padding:14px 20px; }
.tier img { width:170px; height:170px; border-radius:18px; border:5px solid #2b1b24; flex:none; }
.tier b { display:block; font-family:'Luckiest Guy'; font-weight:400; font-size:46px; line-height:1.05; color:#e04848; }
.tier span { display:block; font-size:30px; line-height:1.2; margin-top:6px; }
.row { display:flex; align-items:center; gap:24px; padding:14px 24px; text-align:left; font-size:33px; line-height:1.15; }
.row em { flex:none; width:130px; text-align:center; font-style:normal; font-family:'Luckiest Guy'; font-size:78px; color:#e04848; }
.row small { display:block; font-size:25px; margin-top:4px; }
.six .look .name { font-size:28px; }
.six .look .pic { flex:0 1 auto; min-height:0; height:190px; }
.cta { font-family:'Luckiest Guy'; background:#ffd84a; border:6px solid #2b1b24; border-radius:28px; box-shadow:0 10px 0 #2b1b24; padding:20px 10px 12px; line-height:1.05; }
.fine { color:#fff8ec; font-size:23px; line-height:1.35; text-shadow:0 2px 0 #2b1b24; }
.qr { background:#fff; border:5px solid #2b1b24; border-radius:20px; padding:16px; }
.qr svg { display:block; width:100%; height:auto; }
</style>`;

const logo = (size: number) => `<div class="logo" style="font-size:${size}px">Tardi<span>Geddon</span></div>`;
const big = (text: string, size: number, extra = '') => `<div class="big" style="font-size:${size}px;${extra}">${text}</div>`;
const tier = (img: string, name: string, text: string) =>
  `<div class="cream tier" style="margin-bottom:26px"><img src="${publicPic(`media/giveaway/${img}`)}"><div><b>${name}</b><span>${text}</span></div></div>`;
const row = (n: string, text: string, small = '') => `<div class="cream row" style="margin-bottom:24px"><em>${n}</em><div>${text}${small ? `<small>${small}</small>` : ''}</div></div>`;
const cta = (size: number) => `<div class="cta" style="font-size:${size}px">Enter free: ${URL_TEXT}</div>`;
const fine = (bottom: number, text = SMALL) => `<div class="abs fine" style="bottom:${bottom}px">${text}</div>`;

interface Card { file: string; w: number; h: number; body: string }

const cards: Card[] = [
  {
    file: 'giveaway-1-26-prizes', w: 1080, h: 1350,
    body: `<div class="sky">${ground(190, 28)}</div>
      <div class="abs" style="top:44px;display:flex;justify-content:center">${logo(84)}</div>
      <div class="abs" style="top:172px">${big('26 prizes', 176)}</div>
      <div class="abs" style="top:372px"><span class="pill" style="font-size:44px">Free to enter</span></div>
      ${shot('shot-crater.webp', 'left:170px;top:494px;width:740px;height:416px;transform:rotate(-2deg)')}
      ${tardi(RED, 'champion', 'width:270px;left:30px;top:760px')}
      ${tardi(BLUE, 'launchwinner', 'width:250px;left:790px;top:770px;transform:scaleX(-1)')}
      <div class="abs cream" style="top:960px;padding:18px;font-size:34px;line-height:1.25">Prizes include looks that are never sold, up to<br><b style="color:#e04848">every Shop look + a world you design with us</b></div>
      <div class="abs" style="top:1116px">${cta(46)}</div>
      ${fine(22)}`,
  },
  {
    file: 'giveaway-2-prizes', w: 1080, h: 1350,
    body: `<div class="sky">${ground(190, 28)}</div>
      <div class="abs" style="top:46px">${big('What you could win', 78)}</div>
      <div class="abs" style="top:172px">
        ${tier('prize-grand.jpg', '1 Grand prize', 'Every look in the Shop, both launch sets, and a world and music track you design with us')}
        ${tier('prize-second.jpg', '5 Second prizes', 'The Champion set, the Winner set and the looks in every Shop bundle')}
        ${tier('prize-third.jpg', '20 Third prizes', 'The Winner set and a Shop bundle of your choice')}
      </div>
      <div class="abs cream" style="top:858px;padding:16px;font-size:33px">Every winner gets the 🏆 Launch Winner badge</div>
      ${tardi(GOLD, 'champion', 'width:230px;left:425px;top:945px')}
      <div class="abs" style="top:1130px">${cta(46)}</div>
      ${fine(22)}`,
  },
  {
    file: 'giveaway-3-bonus-entries', w: 1080, h: 1350,
    body: `<div class="sky">${ground(190, 28)}</div>
      <div class="abs" style="top:48px">${big('Already in?', 92)}${big('Boost your entry', 82, 'color:#fff8ec;margin-top:6px')}</div>
      <div class="abs" style="top:284px">
        ${row('+3', 'for each friend who enters with your link', 'Your personal link is on the entry page. Invite people you know.')}
        ${row('+5', 'for making a free TardiGeddon account', 'Tell us your player name on the entry page.')}
        ${row('+1', 'for each follow or join', 'Instagram, TikTok, YouTube, Facebook, X, Bluesky, Twitch, Reddit, Discord, itch.io, IGDB')}
      </div>
      <div class="abs" style="top:842px;font-size:34px">Up to <b style="color:#e04848">25 bonus entries</b> each. Every entry is a chance.</div>
      ${tardi(GREEN, 'partyhat', 'width:250px;left:180px;top:900px')}
      ${tardi(RED, 'crown', 'width:250px;left:650px;top:900px;transform:scaleX(-1)')}
      <div class="abs" style="top:1130px">${cta(46)}</div>
      ${fine(22)}`,
  },
  {
    file: 'giveaway-4-champion', w: 1080, h: 1080,
    body: `<div class="sky">${ground(150, 26)}</div>
      <div class="abs" style="top:36px">${big('Never sold. Only won.', 70)}</div>
      <div class="abs six" style="top:140px;display:flex;gap:24px;height:312px">${lookPanel('arena:champion', RED)}${lookPanel('hat:champion', RED)}${lookPanel('grave:champion', RED)}</div>
      <div class="abs six" style="top:476px;display:flex;gap:24px;height:312px">${lookPanel('aim:champion', RED)}${lookPanel('fx:champion', RED)}${lookPanel('music:champion', RED)}</div>
      <div class="abs" style="top:812px;font-size:32px">26 prizes · free to enter · 13+</div>
      <div class="abs" style="top:866px">${cta(42)}</div>
      ${fine(16, 'No purchase needed. Closes 31 January 2027. Not open in Quebec, Italy, Brazil or Vietnam. Rules at the link.')}`,
  },
  {
    file: 'giveaway-5-story', w: 1080, h: 1920,
    body: `<div class="sky">${ground(330, 34)}</div>
      <div class="abs" style="top:190px;display:flex;justify-content:center">${logo(96)}</div>
      <div class="abs" style="top:340px">${big('26 prizes', 186)}</div>
      <div class="abs" style="top:560px"><span class="pill" style="font-size:52px">Free to enter</span></div>
      ${shot('shot-crater.webp', 'left:90px;top:710px;width:900px;height:506px;transform:rotate(-2deg)')}
      ${tardi(RED, 'champion', 'width:330px;left:375px;top:1150px')}
      <div class="abs" style="top:1450px">${cta(48)}</div>
      ${fine(130)}`,
  },
];

// A4 at 96 dpi, for noticeboards, game shops, cafés and libraries.
const flyer: Card = {
  file: 'giveaway-flyer-a4', w: 794, h: 1123,
  body: `<div class="sky">${ground(140, 20)}</div>
    <div class="abs" style="top:30px;left:30px;right:30px;display:flex;justify-content:center">${logo(66)}</div>
    <div class="abs" style="top:126px;left:30px;right:30px">${big('Win 1 of 26 prizes', 62)}</div>
    <div class="abs" style="top:220px;left:30px;right:30px;font-size:26px">Free to enter. Prizes are looks for our free game<br>where tardigrades fight with bazookas.</div>
    ${shot('shot-crater.webp', 'left:142px;top:308px;width:510px;height:287px;transform:rotate(-2deg)')}
    ${tardi(RED, 'champion', 'width:170px;left:30px;top:510px')}
    <div class="cream" style="position:absolute;left:70px;right:70px;top:636px;padding:12px;text-align:center;font-size:22px;line-height:1.35">Top prize: every look in the Shop,<br>plus a world and music track you design with us</div>
    <div class="qr" style="position:absolute;left:287px;top:764px;width:220px">${qr}</div>
    <div class="abs" style="top:1020px;left:30px;right:30px;font-family:'Luckiest Guy';font-size:30px;color:#fff8ec;text-shadow:0 3px 0 #2b1b24">Scan, or go to ${URL_TEXT}</div>
    <div class="abs fine" style="left:30px;right:30px;bottom:10px;font-size:12px">${SMALL}</div>`,
};

mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
try {
  for (const c of [...cards, flyer]) {
    const a4 = c === flyer;
    const p = await browser.newPage({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: a4 ? 3 : 1 });
    await p.setContent(page(CSS + c.body, c.w, c.h), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(dir, `${c.file}.png`) });
    if (a4) await p.pdf({ path: join(dir, `${c.file}.pdf`), width: `${c.w}px`, height: `${c.h}px`, printBackground: true, pageRanges: '1' });
    await p.close();
  }
  console.log(`Rendered ${cards.length + 1} pictures into ${dir}`);
} finally {
  await browser.close();
}
