import { expect, test } from '@playwright/test';

test('game style cards, grouped rules with what changed and Reset, and Ways to play', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the big-screen setup');
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Past the one-time drag-aim intro, which opens the "?" panel by itself (the click below would close it).
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
  await page.goto('/');
  const cards = page.locator('.lobby .style-cards');
  await expect(cards.locator('.style-card')).toHaveCount(9);
  await cards.locator('[data-style=quick]').click();
  await expect(cards.locator('[data-style=quick]')).toHaveAttribute('aria-checked', 'true');

  const customise = page.locator('.lobby .customise');
  if (await customise.isVisible()) await customise.click();
  const panel = page.locator('.custom-panel');
  await expect(panel.locator('.custom-group')).toHaveText(['Teams', 'Rules', 'Weapons and hazards', 'Map']);
  await panel.locator('label', { hasText: 'Turn time' }).locator('select').selectOption({ label: '90s' });
  await expect(cards.locator('[data-style=custom]')).toHaveAttribute('aria-checked', 'true');
  await expect(panel.locator('.custom-changes')).toContainText('Changed from Quick · Turn time: 90s');
  await panel.locator('.custom-reset').click();
  await expect(cards.locator('[data-style=quick]')).toHaveAttribute('aria-checked', 'true');
  await expect(panel.locator('.custom-changes')).toHaveCount(0);

  // The Guide: try a style straight from its card.
  await page.locator('.guide-btn').click();
  await page.locator('.way[data-style=chaos] button').click();
  await expect(page.locator('.hud-timer')).toBeVisible({ timeout: 20_000 });
  // If the CPU goes first, end its go: the game runs slower than real time on CI,
  // where waiting for it to think, walk and shoot could take most of a minute.
  await page.waitForFunction(
    () => {
      const turn = (window as unknown as { __tardi?: { state: { turn: { teamIdx: number; phase: string; timer: number } } } }).__tardi?.state.turn;
      if (turn?.phase !== 'aim') return false;
      if (turn.teamIdx !== 0) turn.timer = 1;
      return turn.teamIdx === 0;
    },
    null,
    { timeout: 45_000, polling: 300 },
  );
  // In the match, "?" opens the firing switches.
  const help = page.locator('.hud-help');
  await expect(help).toBeEnabled();
  await help.click();
  const tap = page.locator('.aim-help').getByRole('switch', { name: 'Tap to fire' });
  await expect(tap).toHaveAttribute('aria-checked', 'false');
  await tap.click();
  await expect(tap).toHaveAttribute('aria-checked', 'true');

  // Back in the lobby after a match: one tip, which can be closed.
  page.once('dialog', (d) => void d.accept());
  await page.getByTitle('Quit to menu').click();
  // A seasonal "what's new" (e.g. the winter festival) takes the spot first: close it.
  const fresh = page.locator('.hub-news:not(.hub-tip):not(.hidden)');
  if (await fresh.isVisible()) await fresh.getByRole('button', { name: 'Dismiss' }).click();
  const tip = page.locator('.hub-tip');
  await expect(tip).toBeVisible();
  const text = await tip.innerText();
  if (text.includes('Did you know?')) {
    await tip.getByRole('button', { name: 'Dismiss' }).click();
    await expect(tip).toBeHidden();
  }
  expect(errors).toEqual([]);
});

test('on a phone the chosen style opens all of them, and the screen still fits', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await page.goto('/');
  await page.locator('.setup-btn').click();
  await page.locator('.style-current').click();
  await expect(page.locator('.style-choice .style-card')).toHaveCount(9);
  const box = page.locator('.style-choice');
  expect(await box.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'test-results/style-choice.png' });
  await box.locator('[data-style=chaos]').click();
  await expect(page.locator('.style-current')).toHaveAttribute('data-style', 'chaos');
  const over = await page.evaluate(() => document.querySelector('.hub-page')!.scrollHeight - document.querySelector('.hub-page')!.clientHeight);
  expect(over).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'test-results/style-setup.png' });
});
