import { expect, test, type Page } from '@playwright/test';

// The Shop on phones (ui/shop.ts homePage/listPage/itemPage, docs/SHOP_REWORK.md §2): a
// home page of group tiles, a list per group with filters, and a page per
// look, with Back stepping out one level at a time. Sized like an iPhone 14
// held sideways (844×390), where the old two-column Shop was hard to use.
// (Big screens show the same pages laid out wide: e2e/shop-desktop.spec.ts.)

const NO_STATS = { onlinePlayed: 0, onlineWon: 0, cpuPlayed: 0, cpuWon: 0, popped: 0, damage: 0, streak: 0, bestStreak: 0, selfDamage: 0, selfPopped: 0, rating: 1000, ratedGames: 0 };
const cors = { 'access-control-allow-origin': 'http://localhost:4173', 'access-control-allow-credentials': 'true' };
const ME = {
  user: { id: 'u', name: 'Sam', email: 's@example.com', emailVerified: true, createdAt: '2026-01-01' },
  owned: [],
  wallet: { coins: 650, slime: 900 },
  stats: NO_STATS,
  shop: true,
  providers: [],
  level: { xp: 900, level: 7, into: 120, need: 400 },
  invite: { code: 'MYCODE12', rewarded: 1, rewardedEver: 2, waiting: 0, invited: 'no', canEnter: false },
};

/** What the account says about Try on (docs/SHOP_REWORK.md §3): online tries left, and the wish list (kept here, as the server would). */
interface Kept {
  wishes: string[];
}

/** The signed-in account the Shop shows, answered here instead of by a server. */
async function mockAccount(page: Page, extra: object = {}): Promise<Kept> {
  const kept: Kept = { wishes: [] };
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ ...ME, tries: { left: 3, used: [] }, wishes: kept.wishes, ...extra }) }));
  await page.route('http://localhost:8787/api/wishes', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' } });
      return;
    }
    kept.wishes = (route.request().postDataJSON() as { wishes: string[] }).wishes;
    await route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ wishes: kept.wishes }) });
  });
  return kept;
}

async function openShop(page: Page, lang = 'en', extra: object = {}): Promise<Kept> {
  await page.setViewportSize({ width: 844, height: 390 });
  const kept = await mockAccount(page, extra);
  await page.goto(lang === 'en' ? '/' : `/?lang=${lang}`);
  await page.locator('[data-go=shop]:not(.nav-coins)').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
  return kept;
}

/** From the Shop's home to the first look of a kind in "Your tardi" (a page of its own). */
async function openFirstLook(page: Page, kind: string): Promise<void> {
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: kind }).click();
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
}

/** The page fits the screen (the Shop's lists scroll inside their own box). */
async function fits(page: Page): Promise<void> {
  const over = await page.evaluate(() => {
    const pg = document.querySelector('.hub-page')!;
    return pg.scrollHeight - pg.clientHeight;
  });
  expect(over).toBeLessThanOrEqual(1);
}

/** Buttons whose text spills out of them. */
const spilling = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, .seg-btn')]
      .filter((b) => b.offsetParent && b.scrollWidth > b.clientWidth + 2)
      .map((b) => b.textContent?.trim()),
  );

test('on a phone the Shop is groups, a list and a page per look, and Back steps out', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await openShop(page);
  // Five groups, Bundles and Gifts: no long row of 25 tabs.
  await expect(page.locator('.shop-tile')).toHaveCount(7);
  await expect(page.locator('.shop-pills')).toHaveCount(0);
  await fits(page);

  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await expect(page.locator('.shop-list-title')).toHaveText('🐻 Your tardi');
  await expect(page.locator('.shop-chip', { hasText: 'Not owned' })).toHaveAttribute('aria-pressed', 'true');
  await fits(page);
  // Slime only: every card shows a Slime price.
  await page.locator('.shop-chip', { hasText: 'Slime' }).click();
  const prices = await page.locator('.shop-card .shop-price').allTextContents();
  expect(prices.length).toBeGreaterThan(0);
  expect(prices.every((p) => p.includes('🟢'))).toBe(true);
  await page.locator('.shop-chip', { hasText: 'Slime' }).click();

  // A look on its own page; the arrow steps to the next one.
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
  const first = await page.locator('.shop-stage-info > b').textContent();
  await page.getByRole('button', { name: 'Next look' }).click();
  await expect(page.locator('.shop-stage-info > b')).not.toHaveText(first ?? '');
  await fits(page);

  await page.locator('.hub-back').click();
  await expect(page.locator('.shop-list-title')).toBeVisible();
  await page.locator('.hub-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();

  // Free stuff: the ways to earn, and the Follow links (plain links, opening outside the game).
  await page.locator('.shop-strip-free').click();
  await expect(page.locator('.free-stuff')).toBeVisible();
  // The challenge prizes' rules say who runs them, and that Apple isn't involved (App Review 5.3.2).
  await expect(page.locator('.prize-sponsor')).toContainText('Apple and Google are not sponsors');
  await expect(page.locator('.prize-sponsor a')).toHaveAttribute('href', /terms-of-service$/);
  await expect(page.locator('.account-invite')).toBeVisible();
  const links = page.locator('.free-stuff .follow-link');
  expect(await links.count()).toBeGreaterThanOrEqual(5);
  for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) expect(href).toMatch(/^https:\/\//);
  await expect(links.first()).toHaveAttribute('target', '_blank');

  await page.locator('.hub-back').click();
  await page.locator('.hub-back').click();
  await expect(page.locator('.lobby-nav')).toBeVisible();
});

/** Contrast ratio (WCAG) of two CSS rgb()/rgba() colours: text on the surface it sits on. */
function contrast(fg: string, bg: string): number {
  const lum = (c: string) => {
    const [r, g, b] = (c.match(/\d+(?:\.\d+)?/g) ?? ['0', '0', '0']).slice(0, 3).map((v) => {
      const x = Number(v) / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const dark of [false, true]) {
  test(`the phone Shop's cards and tiles are big and readable (${dark ? 'dark' : 'light'} mode)`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phones only');
    if (dark) await page.addInitScript(() => localStorage.setItem('tardigeddon.access', JSON.stringify({ dark: 'on' })));
    await openShop(page);

    // The home's group tiles: a picture you can see, and a count you can read (12px or more, plenty of contrast).
    const tile = await page.locator('.shop-tile', { hasText: 'Your tardi' }).evaluate((t) => {
      const count = t.querySelector('.shop-tile-count') as HTMLElement;
      const name = t.querySelector('.shop-tile-name') as HTMLElement;
      const cs = getComputedStyle(count);
      return {
        art: (t.querySelector('.shop-tile-art') as HTMLElement).getBoundingClientRect().width,
        countSize: parseFloat(cs.fontSize),
        countOpacity: Number(cs.opacity),
        countColor: cs.color,
        tileBg: getComputedStyle(t).backgroundColor,
        nameSize: parseFloat(getComputedStyle(name).fontSize),
      };
    });
    expect(tile.art).toBeGreaterThanOrEqual(70);
    expect(tile.countSize).toBeGreaterThanOrEqual(12);
    expect(tile.countOpacity).toBe(1);
    expect(contrast(tile.countColor, tile.tileBg)).toBeGreaterThanOrEqual(7);
    expect(tile.nameSize).toBeGreaterThanOrEqual(15);
    await page.screenshot({ path: `test-results/shop-phone-home-${dark ? 'dark' : 'light'}.png` });

    // A list: four cards across, the hat's picture zoomed on the head.
    await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
    await page.locator('.shop-pills .seg-btn', { hasText: 'Hats' }).click();
    const list = await page.locator('.shop-grid').evaluate((g) => {
      const cards = [...g.querySelectorAll<HTMLElement>('.shop-card')];
      const top = cards[0].getBoundingClientRect().top;
      const first = cards[0];
      const art = first.querySelector('.shop-card-art') as HTMLElement;
      const svg = art.querySelector('svg') as SVGElement;
      const px = (sel: string) => parseFloat(getComputedStyle(first.querySelector(sel)!).fontSize);
      return {
        across: cards.filter((c) => Math.abs(c.getBoundingClientRect().top - top) < 2).length,
        cards: cards.length,
        artWidth: art.getBoundingClientRect().width,
        svgHeight: svg.getBoundingClientRect().height,
        viewBox: svg.getAttribute('viewBox'),
        name: px('.shop-card-name'),
        price: px('.shop-price'),
        rarity: px('.rarity'),
        nameColor: getComputedStyle(first.querySelector('.shop-card-name')!).color,
        cardBg: getComputedStyle(first).backgroundColor,
        overflow: cards.some((c) => c.scrollWidth > c.clientWidth + 1),
      };
    });
    expect(list.across).toBe(4);
    expect(list.artWidth).toBeGreaterThanOrEqual(150);
    // Cropped to the head, not the whole tardi (the mascot's own viewBox is "-40 -40 80 60"): the hat is big.
    expect(list.viewBox).not.toBe('-40 -40 80 60');
    expect(list.svgHeight).toBeGreaterThanOrEqual(100);
    expect(list.name).toBeGreaterThanOrEqual(13);
    expect(list.price).toBeGreaterThanOrEqual(13);
    expect(list.rarity).toBeGreaterThanOrEqual(10);
    expect(contrast(list.nameColor, list.cardBg)).toBeGreaterThanOrEqual(7);
    expect(list.overflow).toBe(false);
    await page.screenshot({ path: `test-results/shop-phone-list-${dark ? 'dark' : 'light'}.png` });

    // Skins show the whole tardi (the mascot's own viewBox), still a big picture.
    await page.locator('.shop-pills .seg-btn', { hasText: 'Skins' }).click();
    const skin = await page.locator('.shop-card-art svg').first().evaluate((s) => ({ viewBox: s.getAttribute('viewBox'), h: s.getBoundingClientRect().height }));
    expect(skin.viewBox).toBe('-40 -40 80 60');
    expect(skin.h).toBeGreaterThanOrEqual(90);

    // Big text: three across.
    await page.evaluate(() => document.documentElement.setAttribute('data-big-text', ''));
    const three = await page.locator('.shop-grid').evaluate((g) => {
      const cards = [...g.querySelectorAll<HTMLElement>('.shop-card')];
      const top = cards[0].getBoundingClientRect().top;
      return cards.filter((c) => Math.abs(c.getBoundingClientRect().top - top) < 2).length;
    });
    expect(three).toBe(3);
  });
}

for (const lang of ['es', 'pt-BR', 'de', 'fr', 'ja']) {
  test(`in ${lang} the phone Shop fits, with no text spilling out of buttons`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phones only');
    await openShop(page, lang);
    await fits(page);
    expect(await spilling(page)).toEqual([]);
    await page.locator('.shop-tile').nth(2).click(); // Show off: the group with the most kinds
    await expect(page.locator('.shop-list-title')).toBeVisible();
    await fits(page);
    expect(await spilling(page)).toEqual([]);
    await page.locator('.shop-card').first().click();
    await expect(page.locator('.shop-item-page')).toBeVisible();
    await fits(page);
    expect(await spilling(page)).toEqual([]);
    await page.screenshot({ path: `test-results/shop-${lang}-item.png` });
    // Try on, Try in practice, Wish and Wear it online: all there, and each at least 40px tall to tap.
    for (const sel of ['.shop-tryon', '.shop-practice', '.shop-wish', '.shop-online-btn']) {
      const box = await page.locator(sel).boundingBox();
      expect(box, sel).not.toBeNull();
      expect(box!.height, sel).toBeGreaterThanOrEqual(39);
    }
    await page.locator('.shop-tryon').click();
    await expect(page.locator('.fitting')).toBeVisible();
    await fits(page);
    expect(await spilling(page)).toEqual([]);
    await page.screenshot({ path: `test-results/shop-${lang}-fitting.png` });
  });
}

/** What /api/me says about this week's challenge prizes (src/challenge/prizes.ts ChallengePrizeStatus): a player who can't win coins yet (all three reasons), with last week's wins. */
const PRIZES_BLOCKED = {
  challengePrizes: {
    week: '2026-12-07',
    ends: '2026-12-14T00:00:00.000Z',
    eligible: { ok: false, missing: ['email', 'age', 'matches'], daysLeft: 5, matchesLeft: 7 },
    kinds: [
      { kind: 'targets', best: { value: 7, ticks: 4210 }, place: 4, prize: 0, gold: 3 },
      { kind: 'rope', best: { value: 1337, ticks: 1337 }, place: 12, prize: 0, gold: 1 },
    ],
    last: {
      week: '2026-11-30',
      wins: [
        { kind: 'targets', reason: 'place', place: 1, coins: 100, held: false },
        { kind: 'rope', reason: 'gold', place: null, coins: 20, held: true },
      ],
    },
  },
};

for (const lang of ['en', 'es', 'pt-BR', 'de', 'fr', 'ja']) {
  test(`in ${lang} the Free stuff page's weekly prizes fit the phone`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phones only');
    await openShop(page, lang, PRIZES_BLOCKED);
    await page.locator('.shop-strip-free').click();
    const card = page.locator('.prize-week');
    await expect(card).toHaveCount(1);
    await card.scrollIntoViewIfNeeded();
    // Both challenges, each reason they can't win yet, and last week's two prizes.
    await expect(card.locator('.prize-kind')).toHaveCount(2);
    await expect(card.locator('.prize-why-list li')).toHaveCount(3);
    await expect(card.locator('.prize-last > span')).toHaveCount(2);
    const spill = await card.evaluate((c) => ({
      wide: c.scrollWidth - c.clientWidth,
      outside: [...c.querySelectorAll<HTMLElement>('*')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).length,
    }));
    expect(spill.wide).toBeLessThanOrEqual(1);
    expect(spill.outside).toBe(0);
    await fits(page);
    expect(await spilling(page)).toEqual([]);
    await page.screenshot({ path: `test-results/shop-${lang}-prizes.png` });
  });
}

test('the Free stuff page tells a player who can win coins their place, and no reasons why not', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  const open = {
    challengePrizes: {
      ...PRIZES_BLOCKED.challengePrizes,
      eligible: { ok: true, missing: [], daysLeft: 0, matchesLeft: 0 },
      kinds: [
        { kind: 'targets', best: { value: 8, ticks: 3000 }, place: 2, prize: 60, gold: 5 },
        { kind: 'rope', best: null, place: null, prize: 0, gold: 0 },
      ],
      last: undefined,
    },
  };
  await openShop(page, 'en', open);
  await page.locator('.shop-strip-free').click();
  const card = page.locator('.prize-week');
  await expect(card.locator('.prize-ok')).toHaveText('✅ You can win coins.');
  await expect(card.locator('.prize-why')).toHaveCount(0);
  await expect(card.locator('.prize-last')).toHaveCount(0);
  const targets = card.locator('.prize-kind').first();
  await expect(targets).toContainText('Place 2');
  await expect(targets).toContainText('60 coins right now');
  await expect(targets).toContainText('Gold days: 5 of 5');
  await expect(card.locator('.prize-kind').nth(1)).toContainText('No score yet this week.');
});

test('Try on two looks: the fitting room shows both with their total, and Clear empties it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await openShop(page);
  await openFirstLook(page, 'Hats');
  await page.locator('.shop-tryon').click();
  await expect(page.locator('.fit-chip')).toHaveCount(1);
  await page.locator('.hub-back').click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Skins' }).click();
  await page.locator('.shop-card').first().click();
  await page.locator('.shop-tryon').click();
  await expect(page.locator('.fit-chip')).toHaveCount(2);
  await expect(page.locator('.fit-total')).toContainText(/🪙|🟢/);
  await expect(page.locator('.fitting .big-btn').first()).toBeVisible();
  await fits(page);
  await page.screenshot({ path: 'test-results/shop-tryon-two.png' });

  // Nothing was put on the real team: it's only in the fitting room.
  expect(await page.evaluate(() => localStorage.getItem('tardigeddon.teams') ?? '')).not.toMatch(/witch|hardhat/);

  await page.locator('.fitting-clear').click();
  await expect(page.locator('.fitting')).toHaveCount(0);
});

test('Wish: up to three go on a shelf on the Shop home, and a fourth asks which to swap out', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  const kept = await openShop(page);
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Hats' }).click();
  for (let i = 0; i < 3; i++) {
    await page.locator('.shop-card').nth(i).click();
    await page.locator('.shop-wish').click();
    await expect(page.locator('.shop-wish')).toHaveClass(/\bon\b/);
    await page.locator('.hub-back').click();
  }
  expect(kept.wishes).toHaveLength(3);

  // The fourth: the page asks which wish makes way (no pop-up), and nothing changes until one is picked.
  await page.locator('.shop-card').nth(3).click();
  await page.locator('.shop-wish').click();
  await expect(page.locator('.wish-swap')).toBeVisible();
  await expect(page.locator('.wish-swap-btn')).toHaveCount(3);
  expect(kept.wishes).toHaveLength(3);
  await fits(page);
  await page.screenshot({ path: 'test-results/shop-wish-swap.png' });
  const out = kept.wishes[0];
  await page.locator('.wish-swap-btn').first().click();
  await expect(page.locator('.wish-swap')).toHaveCount(0);
  await expect(page.locator('.shop-wish')).toHaveClass(/\bon\b/);
  expect(kept.wishes).toHaveLength(3);
  expect(kept.wishes).not.toContain(out);

  // On the Shop's home, the shelf.
  await page.locator('.hub-back').click();
  await page.locator('.hub-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
  await expect(page.locator('.shop-wishes .shop-card')).toHaveCount(3);
  await fits(page);
  await page.screenshot({ path: 'test-results/shop-wish-shelf.png' });
});

test('looks that move (a dance, a trail) play on their page, and hold still with Reduce motion', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await openShop(page);
  await page.locator('.shop-tile', { hasText: 'Show off' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Dances' }).click();
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-stage-art.moving')).toBeVisible();
  const playing = () => page.locator('.shop-stage-art.moving .mv').first().evaluate((e) => getComputedStyle(e).animationName);
  expect(await playing()).not.toBe('none');
  await page.screenshot({ path: 'test-results/shop-dance-moving.png' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(playing).toBe('none');
});

test('online room: tap a tardigrade to see its style, tap a look to open it in the Shop, and Back returns to the room', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ ...ME, tries: { left: 3, used: [] }, wishes: [] }) }));
  // A pretend game server: it answers "create a room" with a lobby of two, the other player in a witch hat.
  const team = (name: string, color: number, extra = {}) => ({ name, color, hat: 'beanie', names: ['a', 'b', 'c', 'd'], ...extra });
  const room = {
    t: 'room',
    code: 'ABCDE',
    token: 'tok',
    you: 0,
    started: false,
    slots: [
      { team: team('Me', 0xe04848), cpu: false, host: true, connected: true },
      { team: team('Pip', 0x4a8fe0, { hat: 'witch', skin: 'ghost', fx: 'shadow' }), cpu: false, host: false, connected: true, pid: 'p2' },
    ],
  };
  await page.routeWebSocket(/localhost:8787/, (ws) => {
    ws.onMessage((raw) => {
      const m = JSON.parse(String(raw)) as { t: string };
      if (m.t === 'create') ws.send(JSON.stringify(room));
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play online' }).click();
  await page.getByRole('button', { name: 'Create a room' }).click();
  await expect(page.locator('.room-code')).toHaveText('ABCDE');
  await expect(page.locator('.online-hint')).toBeVisible();

  await page.locator('.lobby-slot').nth(1).locator('.lobby-pic').click();
  await expect(page.locator('.their-grid .their-look')).toHaveCount(15);
  // The paid looks are buttons into the Shop; the free ones are just shown.
  expect(await page.locator('.their-grid button.their-look').count()).toBe(3);
  expect(await page.locator('.their-grid .their-look.free').count()).toBe(12);
  await page.screenshot({ path: 'test-results/their-style.png' });
  // Back to the room, then in again and on to the Shop.
  await page.getByRole('button', { name: '← Back to the room' }).click();
  await expect(page.locator('.room-code')).toHaveText('ABCDE');
  await page.locator('.lobby-slot').nth(1).locator('.lobby-pic').click();
  await page.locator('.their-grid button.their-look').first().click();
  await expect(page.locator('.shop-item-page .shop-stage-info > b')).toBeVisible();
  await expect(page.locator('.shop-tryon')).toBeVisible();
  await fits(page);
  await page.screenshot({ path: 'test-results/their-style-shop.png' });
  await page.locator('.hub-back').click();
  await expect(page.locator('.room-code')).toHaveText('ABCDE');
  await expect(page.locator('.lobby-slot')).toHaveCount(2);
});

test('Try in practice: the practice match wears the look, and the real team is never changed', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await openShop(page);
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Hats' }).click();
  await page.locator('.shop-card[aria-label^="Witch hat,"]').click();
  await page.locator('.shop-practice').click();
  await expect(page.locator('.hud-timer')).toBeVisible({ timeout: 30_000 });
  const worn = await page.evaluate(() => (window as unknown as { __tardi: { state: { teams: { hat: string }[] } } }).__tardi.state.teams[0].hat);
  expect(worn).toBe('witch');
  expect(await page.evaluate(() => localStorage.getItem('tardigeddon.teams') ?? '')).not.toContain('witch');
});
