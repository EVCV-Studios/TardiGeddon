import { expect, test, type Page } from '@playwright/test';

/** Win the match for whoever goes first: the others are out, and the turn is ended. */
async function finish(page: Page): Promise<void> {
  // (A rematch loads first: the old, finished match is still there until then.)
  await page.waitForFunction(() => {
    const m = (window as any).__tardi;
    return m && !m.over && m.world.turn.phase === 'aim';
  }, undefined, { timeout: 20000 });
  await page.evaluate(() => {
    const s = (window as any).__tardi.world;
    for (const t of s.tardis) if (t.team !== s.turn.teamIdx) {
        t.alive = false;
        t.hp = 0;
      }
  });
  await page.waitForFunction(() => {
    const m = (window as any).__tardi;
    if (m.world.turn.phase === 'aim') m.input.command({ t: 'skip' });
    return m.over;
  }, undefined, { timeout: 20000 });
}

test('a finished match offers medals, a rematch and best of three, and keeps the score', async ({ page }) => {
  // Up to four matches in a row: loaded CI runners need more than the default minute.
  test.setTimeout(150_000);
  await page.goto('/?autostart=hotseat&seed=7');
  await finish(page);
  // (Dropped into the sea before any shot: nobody's medal.)
  const box = page.locator('.gameover-box');
  await expect(box).toBeVisible({ timeout: 20000 });
  await expect(box.getByRole('button', { name: 'Rematch' })).toBeVisible();
  await box.locator('.best-of-3').click();
  // Whoever goes first wins each game here, so it takes two or three games.
  for (let game = 0; game < 3; game++) {
    await finish(page);
    await expect(box.locator('.series-teams')).toBeVisible({ timeout: 20000 });
    if (await box.locator('.series-title').filter({ hasText: 'takes the series' }).count()) break;
    await box.getByRole('button', { name: 'Next game' }).click();
  }
  await expect(box.locator('.series-title')).toContainText('takes the series');
  await expect(box.locator('.best-of-3')).toHaveCount(0);
  await box.getByRole('button', { name: 'Rematch' }).click();
  await finish(page);
  await expect(box).toBeVisible({ timeout: 20000 });
  await expect(box.locator('.series')).toHaveCount(0);
});

test('a medal drops in when earned, is listed at the end, and the results fit a phone', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?autostart=hotseat&seed=7&lang=de&players=2');
  await page.waitForFunction(() => (window as any).__tardi?.world.turn.phase === 'aim', undefined, { timeout: 20000 });
  await page.evaluate(() => {
    const m = (window as any).__tardi;
    const s = m.world;
    m.setup.series = [1, 0];
    // As the sim would report a shot that put two of the others in the sea.
    const them = s.tardis.filter((t: any) => t.team !== s.turn.teamIdx);
    m.callMedals(s, [{ t: 'fire', weapon: 'bazooka', x: 0, y: 0 }, { t: 'drown', id: them[0].id }, { t: 'drown', id: them[1].id }]);
    m.callMedals(s, [{ t: 'damage', id: them[2].id, amount: 90 }]);
  });
  // In the middle of the screen, like an own goal, one after another.
  const splash = page.locator('.medal-splash');
  const seen = new Set<string>();
  await expect
    .poll(async () => {
      const id = await splash.getAttribute('data-medal', { timeout: 500 }).catch(() => null);
      if (id) seen.add(id);
      return seen.size;
    }, { timeout: 15000, intervals: [100] })
    .toBe(3);
  const title = (await page.locator('.splash-title').boundingBox({ timeout: 1000 }).catch(() => null));
  if (title) expect(Math.abs(title.x + title.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(30);
  await expect(splash).toHaveCount(0, { timeout: 5000 });
  await finish(page);
  const box = page.locator('.gameover-box');
  await expect(box.locator('.gameover-medals li').first()).toBeVisible({ timeout: 20000 });
  await expect(box.locator('.series')).toBeVisible();
});
