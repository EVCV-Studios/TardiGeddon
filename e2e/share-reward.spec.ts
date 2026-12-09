import { expect, test, type Page } from '@playwright/test';

// Earn a look by sharing (docs/SHOP_REWORK.md §4, src/shop/shareRewards.ts): the
// Free stuff page has a card with both looks, and tapping Share on the results of
// a match asks the server for the look (once) and shows the reward pop-up. The
// server is answered here; its own rules are tested in tests/accounts.test.ts.

const NO_STATS = { onlinePlayed: 0, onlineWon: 0, cpuPlayed: 0, cpuWon: 0, popped: 0, damage: 0, streak: 0, bestStreak: 0, selfDamage: 0, selfPopped: 0, rating: 1000, ratedGames: 0 };
const cors = { 'access-control-allow-origin': 'http://localhost:4173', 'access-control-allow-credentials': 'true' };
const ME = {
  user: { id: 'u', name: 'Sam', email: 's@example.com', emailVerified: true, createdAt: '2026-01-01' },
  owned: [] as string[],
  wallet: { coins: 650, slime: 900 },
  stats: NO_STATS,
  shop: true,
  providers: [],
  level: { xp: 900, level: 7, into: 120, need: 400 },
  invite: { code: 'MYCODE12', rewarded: 1, rewardedEver: 2, waiting: 0, invited: 'no', canEnter: false },
};

interface Account {
  owned: string[];
  /** The kinds asked for, in order. */
  asked: string[];
}

/** A signed-in account that starts owning `owned`, and gives the share looks the way the server does (once). */
async function mockAccount(page: Page, owned: string[] = [], signedIn = true): Promise<Account> {
  const acct: Account = { owned: [...owned], asked: [] };
  await page.route('http://localhost:8787/api/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(signedIn ? { ...ME, owned: acct.owned, tries: { left: 3, used: [] }, wishes: [] } : { ...ME, user: null, owned: [], invite: undefined, level: undefined }) }),
  );
  await page.route('http://localhost:8787/api/share-reward', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' } });
      return;
    }
    const kind = (route.request().postDataJSON() as { kind: string }).kind;
    acct.asked.push(kind);
    const item = kind === 'card' ? 'hat:loudhailer' : 'aim:flashbulb';
    const granted = !acct.owned.includes(item);
    if (granted) acct.owned.push(item);
    await route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ item, granted }) });
  });
  return acct;
}

/** The Free stuff page. */
async function openFreeStuff(page: Page, lang = 'en'): Promise<void> {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(lang === 'en' ? '/' : `/?lang=${lang}`);
  await page.locator('[data-go=shop]:not(.nav-coins)').click();
  await page.locator('.shop-strip-free').click();
  await expect(page.locator('.free-stuff')).toBeVisible();
}

/** Win a hotseat match: the others are out and the turn is ended (as in medals.spec.ts). */
async function finishMatch(page: Page, bestTurn: number): Promise<void> {
  await page.waitForFunction(() => (window as any).__tardi?.world.turn.phase === 'aim', undefined, { timeout: 20000 });
  await page.evaluate((best) => {
    const m = (window as any).__tardi;
    for (const t of m.world.tardis) if (t.team !== m.world.turn.teamIdx) {
      t.alive = false;
      t.hp = 0;
    }
    // As if someone had hit someone: the best-shot button is only there then.
    m.stats.teams[m.world.turn.teamIdx].bestTurn = best;
  }, bestTurn);
  await page.waitForFunction(() => {
    const m = (window as any).__tardi;
    if (m.world.turn.phase === 'aim') m.input.command({ t: 'skip' });
    return m.over;
  }, undefined, { timeout: 20000 });
}

test('Free stuff: a "Share and get a look" card shows both looks, says it is a reward, and fits a phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await mockAccount(page, ['hat:loudhailer']);
  await openFreeStuff(page);
  const card = page.locator('.share-card');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  await expect(card).toContainText('Share and get a look');
  await expect(card).toContainText('A reward for tapping Share');
  await expect(card).toContainText('never sold');
  // Both looks with their art: one got, one to earn, and how to earn it.
  const looks = card.locator('.share-look');
  await expect(looks).toHaveCount(2);
  await expect(looks.nth(0)).toHaveClass(/got/);
  await expect(looks.nth(0)).toContainText('Loud-hailer hat');
  await expect(looks.nth(0)).toContainText('Got it');
  await expect(looks.nth(1)).toContainText('Flashbulb sights');
  await expect(looks.nth(1)).toContainText('Share best shot');
  await expect(card.locator('.share-look-art svg')).toHaveCount(2);
  // No Facebook, Meta or other share SDK on the page, and nothing that posts for the player.
  expect(await page.evaluate(() => Object.keys(window).filter((k) => /^(FB|fbq|_fbq)$/.test(k)))).toEqual([]);
  expect(await page.locator('script[src*="facebook"], script[src*="fbcdn"]').count()).toBe(0);
});

for (const lang of ['en', 'es', 'pt-BR', 'de', 'fr', 'ja']) {
  test(`in ${lang} the share card fits the phone screen, with no text spilling out`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phones only');
    await mockAccount(page);
    await openFreeStuff(page, lang);
    const card = page.locator('.share-card');
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('.share-look')).toHaveCount(2);
    const vp = page.viewportSize()!;
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);
    // The card is short enough to read whole on a 390px-tall screen.
    expect(box.height).toBeLessThanOrEqual(vp.height - 60);
    const spill = await card.evaluate((c) =>
      [...c.querySelectorAll<HTMLElement>('*')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName),
    );
    expect(spill).toEqual([]);
    for (const l of await card.locator('.share-look').all()) {
      const b = (await l.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 1);
    }
    await page.screenshot({ path: `test-results/share-card-${lang}.png` });
  });
}

test('signed out, the card says to sign in first', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await mockAccount(page, [], false);
  await openFreeStuff(page);
  const card = page.locator('.share-card');
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.share-look').first()).toContainText('Sign in to earn it');
});

test('tapping Share on the results asks for the look once, shows the reward pop-up, then moves on to the best shot', async ({ page }) => {
  test.setTimeout(120_000);
  const acct = await mockAccount(page);
  // The phone's own share sheet, answering that the player finished sharing.
  await page.addInitScript(() => {
    (navigator as any).share = async () => {};
  });
  await page.goto('/?autostart=hotseat&seed=7&players=2');
  // Sign in state is loaded with the page: wait for the menu-less match to know the account.
  await page.waitForFunction(() => (window as any).__tardi?.world, undefined, { timeout: 20000 });
  await finishMatch(page, 55);
  const box = page.locator('.gameover-box');
  await expect(box).toBeVisible({ timeout: 20000 });
  // One small line, saying plainly what Share earns.
  const hint = box.locator('.gameover-reward');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('Share your match card once to get the Loud-hailer hat look');
  await page.screenshot({ path: 'test-results/share-results.png' });
  await box.getByRole('button', { name: '📤 Share' }).click();
  const pop = page.locator('.reward-pop');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('A look for sharing!');
  await expect(pop).toContainText('Loud-hailer hat');
  expect(acct.asked).toEqual(['card']);
  await pop.getByRole('button', { name: 'Brilliant!' }).click();
  await expect(pop).toHaveCount(0);
  // The line now offers the other look; sharing the card again gives nothing more.
  await expect(hint).toContainText('Share your best shot once to get the Flashbulb sights look');
  await box.getByRole('button', { name: '📤 Share' }).click();
  await expect.poll(() => acct.asked.length).toBe(1 + 0);
  await expect(page.locator('.reward-pop')).toHaveCount(0);
  // The best shot is its own look.
  await box.getByRole('button', { name: '🎯 Share best shot' }).click();
  await expect(page.locator('.reward-pop')).toContainText('Flashbulb sights');
  expect(acct.asked).toEqual(['card', 'shot']);
  await page.locator('.reward-pop').getByRole('button', { name: 'Brilliant!' }).click();
  await expect(hint).toBeHidden();
  expect(acct.owned.sort()).toEqual(['aim:flashbulb', 'hat:loudhailer']);
});

test('a cancelled share earns nothing, and nobody is hit so there is no best-shot button', async ({ page }) => {
  test.setTimeout(120_000);
  const acct = await mockAccount(page);
  await page.addInitScript(() => {
    (navigator as any).share = async () => {
      throw new DOMException('cancelled', 'AbortError');
    };
  });
  await page.goto('/?autostart=hotseat&seed=7&players=2');
  await page.waitForFunction(() => (window as any).__tardi?.world, undefined, { timeout: 20000 });
  await finishMatch(page, 0);
  const box = page.locator('.gameover-box');
  await expect(box).toBeVisible({ timeout: 20000 });
  // Nobody was hit: no best-shot button.
  await expect(box.getByRole('button', { name: '🎯 Share best shot' })).toHaveCount(0);
  await box.getByRole('button', { name: '📤 Share' }).click();
  await page.waitForTimeout(500);
  expect(acct.asked).toEqual([]);
  await expect(page.locator('.reward-pop')).toHaveCount(0);
});

test('signed out, the results show no reward line and sharing asks nothing', async ({ page }) => {
  test.setTimeout(120_000);
  const acct = await mockAccount(page, [], false);
  await page.addInitScript(() => {
    (navigator as any).share = async () => {};
  });
  await page.goto('/?autostart=hotseat&seed=7&players=2');
  await page.waitForFunction(() => (window as any).__tardi?.world, undefined, { timeout: 20000 });
  await finishMatch(page, 40);
  const box = page.locator('.gameover-box');
  await expect(box).toBeVisible({ timeout: 20000 });
  await expect(box.locator('.gameover-reward')).toBeHidden();
  await box.getByRole('button', { name: '📤 Share' }).click();
  await page.waitForTimeout(500);
  expect(acct.asked).toEqual([]);
});
