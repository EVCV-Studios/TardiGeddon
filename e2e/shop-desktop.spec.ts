import { expect, test, type Page } from '@playwright/test';

// The Shop on big screens (ui/shop.ts deskHomePage, docs/SHOP_REWORK.md): the same
// pages as on a phone (home, a list per group, a page per look; Back and Escape step
// out one level), laid out for a wide screen. The home fits the screen with no
// scrolling: a wallet strip, the showcase, the group tiles and one row of shelves.

const NO_STATS = { onlinePlayed: 0, onlineWon: 0, cpuPlayed: 0, cpuWon: 0, popped: 0, damage: 0, streak: 0, bestStreak: 0, selfDamage: 0, selfPopped: 0, rating: 1000, ratedGames: 0 };
const cors = { 'access-control-allow-origin': 'http://localhost:4173', 'access-control-allow-credentials': 'true' };
const ME = {
  user: { id: 'u', name: 'Sam', email: 's@example.com', emailVerified: true, createdAt: '2026-01-01' },
  owned: [],
  wallet: { coins: 650, slime: 900 },
  stats: NO_STATS,
  shop: true,
  providers: [],
  // The Supporter packs are on sale: the tallest the home gets (a strip of its own).
  supporterSale: true,
  level: { xp: 900, level: 7, into: 120, need: 400 },
  invite: { code: 'MYCODE12', rewarded: 1, rewardedEver: 2, waiting: 0, invited: 'no', canEnter: false },
};

/** Three wished-for looks, and three the player spotted online: every shelf on the home is showing. */
const WISHES = ['hat:witch', 'skin:ghost', 'aim:neon'];
const SPOTTED = ['hat:witch', 'skin:ghost', 'fx:shadow'];

/** The wish list (kept here, as the server would) and the signed-in account the Shop shows. */
async function mockAccount(page: Page, wishes: string[] = []): Promise<{ wishes: string[] }> {
  const kept = { wishes: [...wishes] };
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ ...ME, tries: { left: 3, used: [] }, wishes: kept.wishes }) }));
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

interface OpenOptions {
  size?: { width: number; height: number };
  lang?: string;
  full?: boolean;
}

async function openShop(page: Page, { size = { width: 1440, height: 789 }, lang = 'en', full = false }: OpenOptions = {}): Promise<{ wishes: string[] }> {
  await page.setViewportSize(size);
  const kept = await mockAccount(page, full ? WISHES : []);
  if (full) await page.addInitScript((ids) => localStorage.setItem('tardigeddon.spotted', JSON.stringify(ids)), SPOTTED);
  await page.goto(lang === 'en' ? '/' : `/?lang=${lang}`);
  await page.locator('.hub-tabs button').nth(2).click(); // Shop (the tabs' names follow the language)
  await expect(page.locator('.page-shop-desk .shop-tiles')).toBeVisible();
  return kept;
}

/** Nothing on the page scrolls (the document, the hub's page, and any box inside it), and nothing spills sideways. */
async function fitsWithoutScrolling(page: Page): Promise<void> {
  const r = await page.evaluate(() => {
    const over = (e: Element) => e.scrollHeight - e.clientHeight;
    const boxes = [document.documentElement, ...document.querySelectorAll('.hub-page, .hub-page *')].filter((e) => over(e) > 2 && (e === document.documentElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
    return {
      scrolling: boxes.map((e) => `${e.className || e.tagName}: ${e.scrollHeight}/${e.clientHeight}`),
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageSideways: (document.querySelector('.hub-page')?.scrollWidth ?? 0) - (document.querySelector('.hub-page')?.clientWidth ?? 0),
    };
  });
  expect(r.scrolling).toEqual([]);
  expect(r.sideways).toBeLessThanOrEqual(1);
  expect(r.pageSideways).toBeLessThanOrEqual(1);
}

/** Buttons whose text spills out of them, and boxes whose contents spill out sideways. */
const spilling = (page: Page) =>
  page.evaluate(() => {
    const buttons = [...document.querySelectorAll<HTMLElement>('button, .seg-btn')].filter((b) => b.offsetParent && b.scrollWidth > b.clientWidth + 2).map((b) => b.textContent?.trim());
    const boxes = [...document.querySelectorAll<HTMLElement>('.shop-tile, .shop-mini, .shop-card, .shop-showcase, .show-info, .shop-stage-info, .supporter-strip, .supporter-chip, .shop-shelf-panel')]
      .filter((b) => b.offsetParent && b.scrollWidth > b.clientWidth + 2)
      .map((b) => `${b.className}: ${b.scrollWidth}/${b.clientWidth}`);
    return [...buttons, ...boxes];
  });

for (const [width, height] of [
  [1920, 969],
  [1440, 789],
  [1280, 720],
]) {
  test(`at ${width}×${height} the Shop home fits the screen: no scrolling, nothing sideways`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop only');
    // Every shelf showing is the tallest the home gets.
    await openShop(page, { size: { width, height }, full: true });
    await expect(page.locator('.show-name')).toBeVisible();
    await expect(page.locator('.shop-tile')).toHaveCount(7);
    await expect(page.locator('.shop-wishes .shop-mini')).toHaveCount(3);
    await expect(page.locator('.shop-spotted .shop-mini')).toHaveCount(3);
    await expect(page.locator('.supporter-strip')).toBeVisible();
    await fitsWithoutScrolling(page);
    expect(await spilling(page)).toEqual([]);
    // Every part of the home is on screen, not cut off below the fold.
    for (const sel of ['.shop-strip', '.shop-showcase', '.shop-tiles', '.shop-wishes', '.supporter-strip']) {
      const box = await page.locator(sel).boundingBox();
      expect(box, sel).not.toBeNull();
      expect(box!.y + box!.height, sel).toBeLessThanOrEqual(height + 1);
    }
    await page.screenshot({ path: `test-results/shop-desktop-home-${width}x${height}.png` });
  });
}

test('the showcase leads with a look, opens its page, and holds still with Reduce motion', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await openShop(page);
  const name = (await page.locator('.show-name').textContent()) ?? '';
  expect(name.length).toBeGreaterThan(0);
  // The picks under it change which look is on show, without leaving the home.
  await page.locator('.show-pick').nth(1).click();
  await expect(page.locator('.show-pick').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.show-name')).not.toHaveText(name);
  // Rays turn while it plays, and stop with Reduce motion.
  const rays = () => page.locator('.show-rays').evaluate((e) => getComputedStyle(e).animationName);
  expect(await rays()).not.toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(rays).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // "Try it on" opens the look's own page.
  const shown = (await page.locator('.show-name').textContent()) ?? '';
  await page.locator('.show-go').click();
  await expect(page.locator('.shop-item-page .shop-stage-info > b')).toHaveText(shown);
});

test('a group opens its list, a look opens its page with Try on, and Back (or Escape) steps out one level at a time', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await openShop(page);
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await expect(page.locator('.shop-list-title')).toHaveText('🐻 Your tardi');
  await expect(page.locator('.shop-chip', { hasText: 'Not owned' })).toHaveAttribute('aria-pressed', 'true');
  // Slime only: every card shows a Slime price.
  await page.locator('.shop-chip', { hasText: 'Slime' }).click();
  const prices = await page.locator('.shop-card .shop-price').allTextContents();
  expect(prices.length).toBeGreaterThan(0);
  expect(prices.every((p) => p.includes('🟢'))).toBe(true);
  await page.locator('.shop-chip', { hasText: 'Slime' }).click();
  await page.screenshot({ path: 'test-results/shop-desktop-list.png' });

  // A look on its own page, with Try on and the stepping arrows.
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
  await expect(page.locator('.shop-tryon')).toBeVisible();
  await fitsWithoutScrolling(page);
  const first = await page.locator('.shop-stage-info > b').textContent();
  await page.getByRole('button', { name: 'Next look' }).click();
  await expect(page.locator('.shop-stage-info > b')).not.toHaveText(first ?? '');
  await page.screenshot({ path: 'test-results/shop-desktop-item.png' });

  // Back: item → list → home. Escape does the same.
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-list-title')).toBeVisible();
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
  await page.locator('.shop-tile', { hasText: 'Your shots' }).click();
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.shop-list-title')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.shop-tiles')).toBeVisible();
  // On the home there is nowhere further in the Shop to go back to: Escape does nothing there.
  await page.keyboard.press('Escape');
  await expect(page.locator('.shop-tiles')).toBeVisible();

  // The Shop tab always starts at the home.
  await page.locator('.shop-tile', { hasText: 'Your world' }).click();
  await expect(page.locator('.shop-list-title')).toBeVisible();
  await page.locator('.hub-tabs').getByRole('button', { name: 'Lobby' }).click();
  await page.locator('.hub-tabs').getByRole('button', { name: 'Shop' }).click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
});

test('Free stuff, Get coins, Bundles and Gifts all open from the home, and Back returns to it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await openShop(page);

  await page.locator('.shop-strip-free').click();
  await expect(page.locator('.free-stuff')).toBeVisible();
  await expect(page.locator('.account-invite')).toBeVisible();
  const links = page.locator('.free-stuff .follow-link');
  expect(await links.count()).toBeGreaterThanOrEqual(5);
  for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) expect(href).toMatch(/^https:\/\//);
  await page.screenshot({ path: 'test-results/shop-desktop-free.png' });
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();

  await page.locator('.shop-strip-btn:not(.shop-strip-free)').click();
  await expect(page.locator('.coin-grid')).toBeVisible();
  await expect(page.locator('.coin-grid > *')).toHaveCount(6);
  await page.screenshot({ path: 'test-results/shop-desktop-coins.png' });
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();

  await page.locator('.shop-tile', { hasText: 'Bundles' }).click();
  await expect(page.locator('.shop-card.bundle-card').first()).toBeVisible();
  await page.locator('.shop-card.bundle-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage-info > b')).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-desktop-bundle.png' });
  await page.locator('.shop-back').click();
  await page.locator('.shop-back').click();

  await page.locator('.shop-tile', { hasText: 'Gifts' }).click();
  await expect(page.locator('.shop-list-title')).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-desktop-gifts.png' });
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
});

test('signed out, the strip offers Sign in, and the home still fits', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await page.setViewportSize({ width: 1440, height: 789 });
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ ...ME, user: null, owned: [], wishes: [], supporterSale: false }) }));
  await page.goto('/');
  await page.locator('.hub-tabs button').nth(2).click(); // Shop (the tabs' names follow the language)
  await expect(page.locator('.page-shop-desk .shop-tiles')).toBeVisible();
  await expect(page.locator('.shop-strip .hud-btn', { hasText: 'Sign in' })).toBeVisible();
  await expect(page.locator('.shop-wallet')).toHaveCount(0);
  await fitsWithoutScrolling(page);
  await page.screenshot({ path: 'test-results/shop-desktop-signed-out.png' });
});

for (const lang of ['en', 'es', 'pt-BR', 'de', 'fr', 'ja']) {
  test(`in ${lang} the desktop Shop home and look page fit at 1920×969, with no text spilling`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop only');
    await openShop(page, { size: { width: 1920, height: 969 }, lang, full: true });
    await fitsWithoutScrolling(page);
    expect(await spilling(page)).toEqual([]);
    await page.screenshot({ path: `test-results/shop-desktop-${lang}-home.png` });

    await page.locator('.shop-tile').nth(2).click(); // Show off: the group with the most kinds
    await expect(page.locator('.shop-list-title')).toBeVisible();
    await expect(page.locator('.shop-pills')).toBeVisible();
    expect(await spilling(page)).toEqual([]);
    await page.locator('.shop-card').first().click();
    await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
    await fitsWithoutScrolling(page);
    expect(await spilling(page)).toEqual([]);
    // Try on, Try in practice, Wish and Wear it online: all there.
    for (const sel of ['.shop-tryon', '.shop-practice', '.shop-wish', '.shop-online-btn']) await expect(page.locator(sel), sel).toBeVisible();
    await page.screenshot({ path: `test-results/shop-desktop-${lang}-item.png` });
    await page.locator('.shop-tryon').click();
    await expect(page.locator('.fitting')).toBeVisible();
    await fitsWithoutScrolling(page);
    expect(await spilling(page)).toEqual([]);
  });
}

test('Try on two looks: the fitting room shows both with their total, Wish fills the shelf on the home, Clear empties the room', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  const kept = await openShop(page);
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Hats' }).click();
  await page.locator('.shop-card').first().click();
  await page.locator('.shop-tryon').click();
  await expect(page.locator('.fit-chip')).toHaveCount(1);
  await expect(page.locator('.fit-total')).toBeVisible();
  await page.locator('.shop-wish').click();
  await expect(page.locator('.shop-wish')).toHaveClass(/\bon\b/);
  expect(kept.wishes).toHaveLength(1);

  // A second look: the room keeps the first.
  await page.locator('.shop-back').click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Skins' }).click();
  await page.locator('.shop-card').first().click();
  await page.locator('.shop-tryon').click();
  await expect(page.locator('.fit-chip')).toHaveCount(2);
  await expect(page.locator('.fit-total')).toContainText(/🪙|🟢/);
  await fitsWithoutScrolling(page);
  await page.screenshot({ path: 'test-results/shop-desktop-tryon.png' });

  // Nothing was put on the real team: it's only in the fitting room.
  expect(await page.evaluate(() => localStorage.getItem('tardigeddon.teams') ?? '')).not.toMatch(/witch|hardhat/);

  await page.locator('.fitting-clear').click();
  await expect(page.locator('.fitting')).toHaveCount(0);

  // The wish is a shelf on the home.
  await page.locator('.shop-back').click();
  await page.locator('.shop-back').click();
  await expect(page.locator('.shop-wishes .shop-mini')).toHaveCount(1);
  await fitsWithoutScrolling(page);
});

test('a fourth wish asks which to swap out, on the look page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  const kept = await openShop(page, { full: true });
  await page.locator('.shop-tile', { hasText: 'Your tardi' }).click();
  await page.locator('.shop-pills .seg-btn', { hasText: 'Hats' }).click();
  // Three wishes already (the Witch hat is one of them); wish a hat that isn't.
  await page.locator('.shop-card:not([aria-label^="Witch hat,"])').first().click();
  await page.locator('.shop-wish').click();
  await expect(page.locator('.wish-swap')).toBeVisible();
  await expect(page.locator('.wish-swap-btn')).toHaveCount(3);
  expect(kept.wishes).toHaveLength(3);
  await fitsWithoutScrolling(page);
  await page.screenshot({ path: 'test-results/shop-desktop-wish-swap.png' });
  const out = kept.wishes[0];
  await page.locator('.wish-swap-btn').first().click();
  await expect(page.locator('.wish-swap')).toHaveCount(0);
  expect(kept.wishes).toHaveLength(3);
  expect(kept.wishes).not.toContain(out);
});

test('Try in practice: the practice match wears the look, and the real team is never changed', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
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

test('dark mode: the home and a look page keep their text readable and nothing scrolls', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await page.addInitScript(() => localStorage.setItem('tardigeddon.access', JSON.stringify({ dark: 'on' })));
  await openShop(page, { full: true });
  await expect(page.locator('html')).toHaveClass(/dark/);
  await fitsWithoutScrolling(page);
  await page.screenshot({ path: 'test-results/shop-desktop-dark-home.png' });
  await page.locator('.shop-tile').first().click();
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-desktop-dark-item.png' });
});

test('a narrower window (a tablet upright) shows the same Shop, as a page that scrolls', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await openShop(page, { size: { width: 820, height: 1180 } });
  await expect(page.locator('.show-name')).toBeVisible();
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(1);
  expect(await spilling(page)).toEqual([]);
  await page.screenshot({ path: 'test-results/shop-desktop-tablet-home.png' });
  await page.locator('.shop-tile').first().click();
  await page.locator('.shop-card').first().click();
  await expect(page.locator('.shop-item-page .shop-stage')).toBeVisible();
  await expect(page.locator('.shop-tryon')).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-desktop-tablet-item.png' });
});
