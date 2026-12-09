import { expect, test, type Page } from '@playwright/test';

// The Shop on phones (ui/shop.ts renderPhoneShop, docs/SHOP_REWORK.md §2): a
// home page of group tiles, a list per group with filters, and a page per
// look, with Back stepping out one level at a time. Sized like an iPhone 14
// held sideways (844×390), where the old two-column Shop was hard to use.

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

async function openShop(page: Page, lang = 'en'): Promise<void> {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(ME) }));
  await page.goto(lang === 'en' ? '/' : `/?lang=${lang}`);
  await page.locator('[data-go=shop]:not(.nav-coins)').click();
  await expect(page.locator('.shop-tiles')).toBeVisible();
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
  await expect(page.locator('.account-invite')).toBeVisible();
  const links = page.locator('.free-stuff .follow-link');
  expect(await links.count()).toBeGreaterThanOrEqual(5);
  for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) expect(href).toMatch(/^https:\/\//);
  await expect(links.first()).toHaveAttribute('target', '_blank');

  await page.locator('.hub-back').click();
  await page.locator('.hub-back').click();
  await expect(page.locator('.lobby-nav')).toBeVisible();
});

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
  });
}
