// The "play, enter, share" advert for social media: three pictures from one design
// (square, vertical story, landscape link card) → store/social/advert-*.png.
// The giveaway is free to enter and liking or sharing is never a way to enter
// (site/legal/launch-giveaway-rules.md), so the three steps are separate and the small
// print says so. No dates or urgency words.
//
//   npx tsx scripts/advert-images.ts     (PW_CHROMIUM_PATH=/opt/pw-browsers/chromium in sandboxes)

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { BLUE, GOLD, RED, ground, page, publicPic, root, shot, tardi } from './social-art';

const out = join(root, 'store', 'social');
const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const CRED = css(RED);
const CBLUE = css(BLUE);
const CGOLD = css(GOLD);

const step = (n: number, title: string, sub: string, color: string, size: number) =>
  `<div style="display:flex;align-items:center;gap:${size * 0.3}px;background:#fff8ec;border:6px solid #2b1b24;border-radius:${size * 0.45}px;box-shadow:0 10px 0 #2b1b24;padding:${size * 0.2}px ${size * 0.35}px">
    <div class="big" style="flex:none;width:${size * 1.1}px;height:${size * 1.1}px;border-radius:50%;background:${color};border:6px solid #2b1b24;display:flex;align-items:center;justify-content:center;font-size:${size * 0.8}px;color:#fff;-webkit-text-stroke:3px #2b1b24;text-shadow:0 4px 0 #2b1b24">${n}</div>
    <div><div class="big" style="font-size:${size * 0.9}px;color:#2b1b24;-webkit-text-stroke:0;text-shadow:none">${title}</div><div style="font-size:${size * 0.5}px;margin-top:2px">${sub}</div></div>
  </div>`;

const SMALL = 'Free to enter. Ages 13+. Liking and sharing aren’t needed to enter. Rules at tardigeddon.com/giveaway. Not sponsored by or associated with any social network.';

/** Square 1080×1080 and the vertical story share this layout; `h` is the height. */
const stack = (w: number, h: number) => {
  const tall = h > w;
  const prizeSize = tall ? 640 : 330;
  return page(
    `<div class="sky" style="background:linear-gradient(#7fd3f7, #d9f3ff 70%)">
      ${ground(tall ? 150 : 90, 12)}
      <div class="center" style="position:absolute;left:0;right:0;top:${tall ? 110 : 22}px"><div class="logo" style="font-size:${tall ? 138 : 112}px">Tardi<span>Geddon</span></div>
        <div class="big" style="font-size:${tall ? 62 : 40}px;color:#fff;margin-top:${tall ? 30 : 10}px">Win free looks in the Launch Giveaway!</div></div>
      ${tall ? shot('shot-aim.webp', `left:110px;top:430px;width:860px;height:480px;transform:rotate(-1.5deg)`) : shot('shot-aim.webp', `left:250px;top:235px;width:580px;height:325px;transform:rotate(-1.5deg)`)}
      ${tall ? tardi(RED, 'beanie', 'width:270px;left:50px;top:1530px;transform:rotate(-6deg)') + tardi(BLUE, 'crown', 'width:250px;right:50px;top:1545px;transform:rotate(6deg)') : tardi(RED, 'beanie', 'width:190px;left:35px;top:370px;transform:rotate(-6deg)') + tardi(BLUE, 'crown', 'width:175px;right:35px;top:380px;transform:rotate(6deg)')}
      <div style="position:absolute;left:${tall ? 80 : 70}px;right:${tall ? 80 : 70}px;top:${tall ? 970 : 610}px;display:flex;flex-direction:column;gap:${tall ? 26 : 14}px">
        ${step(1, 'Play the game', 'Free: tardigeddon.com/play', CRED, tall ? 66 : 44)}
        ${step(2, 'Enter the giveaway', 'Free entry: tardigeddon.com/giveaway', CGOLD, tall ? 66 : 44)}
        ${step(3, 'Like &amp; share TardiGeddon', 'Tell your friends!', CBLUE, tall ? 66 : 44)}
      </div>
      <div style="position:absolute;left:60px;right:60px;bottom:${tall ? 24 : 12}px;text-align:center;font-size:${tall ? 24 : 18}px;line-height:1.2;color:#fff8ec">${SMALL}</div>
    </div>`,
    w,
    h,
  );
};

/** Landscape link card 1200×675. */
const wide = page(
  `<div class="sky" style="background:linear-gradient(#7fd3f7, #d9f3ff 75%)">
    ${ground(70, 10)}
    <div style="position:absolute;left:50px;top:36px"><div class="logo" style="font-size:96px">Tardi<span>Geddon</span></div>
      <div class="big" style="font-size:34px;color:#fff;margin-top:12px;white-space:nowrap">Win free looks in the Launch Giveaway!</div></div>
    ${shot('shot-aim.webp', 'right:40px;top:40px;width:330px;height:200px;transform:rotate(2deg)')}
    <div style="position:absolute;left:50px;top:215px;width:780px;display:flex;flex-direction:column;gap:14px">
      ${step(1, 'Play the game', 'Free: tardigeddon.com/play', CRED, 38)}
      ${step(2, 'Enter the giveaway', 'Free entry: tardigeddon.com/giveaway', CGOLD, 38)}
      ${step(3, 'Like &amp; share TardiGeddon', 'Tell your friends!', CBLUE, 38)}
    </div>
    ${tardi(RED, 'beanie', 'width:250px;right:55px;top:330px;transform:rotate(5deg)')}
    <div style="position:absolute;left:40px;right:40px;bottom:10px;text-align:center;font-size:15px;line-height:1.2;color:#fff8ec">${SMALL}</div>
  </div>`,
  1200,
  675,
);

const images = [
  { file: 'advert-square.png', w: 1080, h: 1080, html: stack(1080, 1080) },
  { file: 'advert-story.png', w: 1080, h: 1920, html: stack(1080, 1920) },
  { file: 'advert-wide.png', w: 1200, h: 675, html: wide },
];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
for (const img of images) {
  const p = await browser.newPage({ viewport: { width: img.w, height: img.h } });
  await p.setContent(img.html);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(out, img.file), type: 'png' });
  await p.close();
}
await browser.close();
console.log('wrote', images.map((i) => i.file).join(', '));
