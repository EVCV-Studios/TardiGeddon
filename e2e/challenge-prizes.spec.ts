import { expect, test, type Page } from '@playwright/test';

// A daily challenge's result box when signed in (ui/challenge.ts): the board
// has a Today / This week switch, and the week's board shows the coins each
// place wins (docs/SHOP_REWORK.md §4b). Answered here instead of by a server,
// and checked at 844×390, where the box has to fit and scroll rather than spill.

const NO_STATS = { onlinePlayed: 0, onlineWon: 0, cpuPlayed: 0, cpuWon: 0, popped: 0, damage: 0, streak: 0, bestStreak: 0, selfDamage: 0, selfPopped: 0, rating: 1000, ratedGames: 0 };
const cors = { 'access-control-allow-origin': 'http://localhost:4173', 'access-control-allow-credentials': 'true' };
const ME = {
  user: { id: 'u', name: 'Sam', email: 's@example.com', emailVerified: true, createdAt: '2026-01-01' },
  owned: [],
  wallet: { coins: 650, slime: 900 },
  stats: NO_STATS,
  shop: true,
  providers: [],
};

const PRIZES = [100, 60, 40, 20, 20, 20, 20, 20, 20, 20];
const NAMES = ['Ada', 'Sam', 'Bo', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo'];
const rows = (week: boolean) =>
  NAMES.slice(0, 10).map((name, i) => ({ rank: i + 1, name, value: 8 - Math.floor(i / 4), ticks: 3000 + i * 40, you: name === 'Sam', ...(week ? { prize: PRIZES[i] } : {}) }));

async function mockServer(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await page.route('http://localhost:8787/api/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(ME) }));
  await page.route(/localhost:8787\/api\/challenge\/board/, (route) => {
    const url = new URL(route.request().url());
    asked.push(url.searchParams.get('week') ? 'week' : 'day');
    const week = !!url.searchParams.get('week');
    const body = { kind: 'targets', rows: rows(week), me: null, ...(week ? { prizes: PRIZES } : {}) };
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await page.route('http://localhost:8787/api/challenge/submit', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' } });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ me: { rank: 2, name: 'Sam', value: 8, ticks: 3040, you: true }, xp: 40 }) });
  });
  return asked;
}

test('the result box has a Today / This week board, and the week shows each place’s coins, fitting the phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 844, height: 390 });
  const asked = await mockServer(page);
  await page.goto('/?autostart=targets');
  await page.waitForFunction(() => (window as unknown as { __tardi?: { world: { turn: { phase: string } } } }).__tardi?.world.turn.phase === 'aim');
  // Let every one of our turns run out at once, as the other challenge test does.
  await page.waitForFunction(
    () => {
      const w = (window as unknown as { __tardi: { world: { turn: { phase: string; timer: number } } } }).__tardi.world;
      if (w.turn.phase === 'aim') w.turn.timer = 1;
      return !!document.querySelector('.challenge-result');
    },
    null,
    { timeout: 100_000, polling: 200 },
  );

  // Today's board first, with the one-line note about the week's prizes and no coins beside the places.
  const box = page.locator('.gameover-box');
  await expect(box.locator('.board li')).toHaveCount(10);
  await expect(box.locator('.board.prized')).toHaveCount(0);
  await expect(box.locator('.board-note')).toContainText('Best score of the week wins coins: 100, 60 and 40');
  await expect(box.locator('.board-note')).toContainText('Apple and Google are not sponsors'); // App Review 5.3.2
  await expect(box.locator('.board-seg .seg-btn.on')).toHaveText('Today');
  expect(asked).toEqual(['day']);

  // This week: the coins each place wins sit beside places 1 to 10.
  await box.getByRole('button', { name: 'This week' }).click();
  await expect(box.locator('.board.prized')).toHaveCount(1);
  await expect(box.locator('.board-prize')).toHaveText(['🪙 100', '🪙 60', '🪙 40', '🪙 20', '🪙 20', '🪙 20', '🪙 20', '🪙 20', '🪙 20', '🪙 20']);
  await expect(box.locator('.board-seg .seg-btn.on')).toHaveText('This week');
  await expect(box.locator('h2.card-title')).toHaveText('This week’s leaderboard');
  expect(asked).toEqual(['day', 'week']);

  await page.screenshot({ path: info.outputPath('challenge-result.png') });
  // It fits: nothing sticks out of the box sideways, and the box stays on the screen (it scrolls inside itself).
  const spill = await box.evaluate((b) => {
    const r = b.getBoundingClientRect();
    return {
      wide: b.scrollWidth - b.clientWidth,
      outside: [...b.querySelectorAll<HTMLElement>('*')].filter((e) => e.getBoundingClientRect().right > r.right + 1).length,
      top: Math.round(r.top),
      bottom: Math.round(r.bottom),
      screen: window.innerHeight,
    };
  });
  expect(spill.wide).toBeLessThanOrEqual(1);
  expect(spill.outside).toBe(0);
  expect(spill.top).toBeGreaterThanOrEqual(0);
  expect(spill.bottom).toBeLessThanOrEqual(spill.screen + 1);
  await page.screenshot({ path: 'test-results/challenge-week-board.png' });

  // And back to Today.
  await box.getByRole('button', { name: 'Today' }).click();
  await expect(box.locator('.board.prized')).toHaveCount(0);
  await expect(box.locator('h2.card-title')).toHaveText('Today’s leaderboard');
});
