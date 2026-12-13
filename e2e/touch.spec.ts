import { expect, test, type BrowserContext, type Page } from '@playwright/test';

type Aimer = { renderer: { camera: { x: number; y: number; zoom: number } }; state: { turn: { phase: string; aim: number; activeTardi: number }; tardis: { id: number; x: number; y: number }[] } };

type Tardi = { renderer: { camera: { x: number; y: number } }; state: { terrain: { w: number }; turn: { phase: string; target: { x: number; y: number } | null } }; input: { command: (c: unknown) => void } };

test('on a phone, dragging from the tardigrade aims, and the tip is then remembered', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  // The drag-to-aim choice opens by itself once; these tests are past it.
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
  await page.goto('/?autostart=hotseat');
  await page.waitForFunction(() => (window as unknown as { __tardi?: Aimer }).__tardi?.state.turn.phase === 'aim');
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const at = await page.evaluate(() => {
    const m = (window as unknown as { __tardi: Aimer }).__tardi;
    const me = m.state.tardis.find((t) => t.id === m.state.turn.activeTardi)!;
    const c = m.renderer.camera;
    return { x: (me.x - c.x) * c.zoom + innerWidth / 2, y: (me.y - c.y) * c.zoom + innerHeight / 2, aim: m.state.turn.aim };
  });
  await page.screenshot({ path: info.outputPath('aim-tip.png') });
  await touch('touchStart', at.x, at.y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', at.x + i * 15, at.y - i * 12);
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('aim-drag.png') });
  await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __tardi: Aimer }).__tardi.state.turn.aim)).not.toBe(at.aim);
  expect(await page.evaluate(() => localStorage.getItem('tardigeddon.dragAim'))).toBe('1');
});

type Match = {
  renderer: { camera: { x: number; y: number; zoom: number }; aimDrag: { power: number } | null; touchAim: { draw: (a: { arc: unknown[] | null }) => void } };
  state: { projectiles: { vx: number }[]; turn: { phase: string; power: number; activeTardi: number; shotsLeft: number }; tardis: { id: number; x: number; y: number }[] };
};

/** Start a match signed out, and get a finger and the tardi's place on screen. */
async function dragging(page: Page, context: BrowserContext, url = '/?autostart=hotseat&seed=5') {
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __tardi?: Match }).__tardi?.state.turn.phase === 'aim');
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const at = await page.evaluate(() => {
    const m = (window as unknown as { __tardi: Match }).__tardi;
    const me = m.state.tardis.find((t) => t.id === m.state.turn.activeTardi)!;
    const c = m.renderer.camera;
    return { x: (me.x - c.x) * c.zoom + innerWidth / 2, y: (me.y - c.y) * c.zoom + innerHeight / 2 };
  });
  return { touch, at };
}

const fired = (page: Page) => page.evaluate(() => (window as unknown as { __tardi: Match }).__tardi.state.turn.phase !== 'aim');

test('on a phone, with nothing set up, a first drag shows the curve and letting go throws', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  // (The first lesson's map: always the same, with open sky ahead.)
  const { touch, at } = await dragging(page, context, '/?autostart=tutorial');
  await touch('touchStart', at.x, at.y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', at.x + i * 11, at.y - i * 9);
  await page.waitForTimeout(250);
  await page.screenshot({ path: info.outputPath('drag-curve.png') });
  // The shot's real flight is drawn in dots, not a straight line.
  const arc = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        const view = (window as unknown as { __tardi: Match }).__tardi.renderer.touchAim;
        const draw = view.draw;
        view.draw = (a) => {
          view.draw = draw;
          draw.call(view, a);
          done(a.arc?.length ?? 0);
        };
      }),
  );
  expect(arc).toBeGreaterThan(20);
  expect(await fired(page)).toBe(false);
  await touch('touchEnd');
  await expect.poll(() => fired(page)).toBe(true);
});

test('on a phone, letting go back at the tardigrade, or a second finger, calls the throw off', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
  const { touch, at } = await dragging(page, context);
  await touch('touchStart', at.x, at.y);
  for (let i = 1; i <= 6; i++) await touch('touchMove', at.x + i * 15, at.y - i * 10);
  await touch('touchMove', at.x + 8, at.y - 4);
  await page.waitForTimeout(150);
  await touch('touchEnd');
  await page.waitForTimeout(700);
  expect(await fired(page)).toBe(false);
  const cdp = await context.newCDPSession(page);
  const two = (type: string, pts: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts });
  const a = { x: at.x, y: at.y, id: 1 };
  const b = { x: at.x + 90, y: at.y - 70, id: 1 };
  const c = { x: at.x - 120, y: at.y - 80, id: 2 };
  await two('touchStart', [a]);
  await two('touchMove', [{ ...b, x: b.x - 20 }]);
  await two('touchMove', [b]);
  await two('touchStart', [b, c]);
  await two('touchEnd', []);
  await page.waitForTimeout(700);
  expect(await fired(page)).toBe(false);
});

test('on a phone, the drag choice sticks for the next visit, signed out', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  await page.goto('/?autostart=hotseat&seed=5');
  // Asked once, by itself, in the first match.
  await page.locator('.aim-help [data-drag=off]').click();
  await expect(page.locator('.aim-help [data-drag=off]')).toHaveAttribute('aria-pressed', 'true');
  // A new tab is a new visit: nothing from this one's session storage.
  const next = await context.newPage();
  const { touch, at } = await dragging(next, context);
  await expect(next.locator('.aim-help')).toBeHidden();
  await touch('touchStart', at.x, at.y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', at.x + i * 11, at.y - i * 9);
  await touch('touchEnd');
  await next.waitForTimeout(700);
  expect(await fired(next)).toBe(false); // it moved the map instead
  await next.locator('.hud-help').click();
  await next.locator('.aim-help [data-drag=fire]').click();
  await expect(next.locator('.aim-help [data-drag=fire]')).toHaveAttribute('aria-pressed', 'true');
});

test('on a phone, the first lesson shows how to throw by dragging, with the setting beside it', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  await dragging(page, context, '/?autostart=tutorial');
  // Straight to the drag step (the ones before it are the desktop tutorial test's).
  await page.evaluate(() => {
    const c = (window as unknown as { __tardi: { coach: { step: number; steps: { id?: string }[] } } }).__tardi.coach;
    c.step = c.steps.findIndex((s) => s.id === 'drag');
  });
  const card = page.locator('.coach');
  await expect(card).toContainText('Throw by dragging');
  await page.waitForTimeout(1700);
  await page.screenshot({ path: info.outputPath('lesson-drag.png') });
  await card.locator('[data-drag=off]').click();
  await expect(card).toContainText('Dragging doesn’t throw');
  await card.locator('[data-drag=fire]').click();
  await expect(card).toContainText('Throw by dragging');
  await page.waitForTimeout(600); // the view settles
  const { touch, at } = await (async () => {
    const cdp = await context.newCDPSession(page);
    const at = await page.evaluate(() => {
      const m = (window as unknown as { __tardi: Match }).__tardi;
      const me = m.state.tardis.find((t) => t.id === m.state.turn.activeTardi)!;
      const c = m.renderer.camera;
      return { x: (me.x - c.x) * c.zoom + innerWidth / 2, y: (me.y - c.y) * c.zoom + innerHeight / 2 };
    });
    return { at, touch: (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }) };
  })();
  await touch('touchStart', at.x, at.y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', at.x + i * 11, at.y - i * 9);
  await touch('touchEnd');
  await expect(card).not.toContainText('Throw by dragging', { timeout: 15_000 });
});

test('names stay an ordinary size on screen when the view moves in on the winner', async ({ page, context }, info) => {
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
  await dragging(page, context);
  type Labels = { renderer: { camera: { zoom: number }; tardiViews: Map<number, { root: { visible: boolean }; label: { visible: boolean; scale: { y: number } } }> }; state: { turn: { activeTardi: number }; tardis: { id: number; alive: boolean; hp: number }[] }; input: { command: (c: unknown) => void } };
  await page.evaluate(() => {
    const m = (window as unknown as { __tardi: Labels }).__tardi;
    // One winner left, so the view goes right in (several are framed together, from further out).
    for (const t of m.state.tardis) if (t.id !== m.state.turn.activeTardi) Object.assign(t, { alive: false, hp: 0 });
    m.input.command({ t: 'skip' });
  });
  await page.waitForFunction(() => (window as unknown as { __tardi: Labels }).__tardi.renderer.camera.zoom > 1.9, undefined, { timeout: 20_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath('winner.png') });
  const big = await page.evaluate(() => {
    const r = (window as unknown as { __tardi: Labels }).__tardi.renderer;
    return Math.max(...[...r.tardiViews.values()].filter((v) => v.root.visible && v.label.visible).map((v) => v.label.scale.y)) * r.camera.zoom;
  });
  expect(big).toBeLessThanOrEqual(1.51); // of their usual size, however close the view is
});

test('on a phone, dragging the map scrolls it and a tap picks a target', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  // The drag-to-aim choice opens by itself once; these tests are past it.
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
  await page.goto('/?autostart=hotseat');
  await page.waitForFunction(() => (window as unknown as { __tardi?: Tardi }).__tardi?.state.turn.phase === 'aim');
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

  const before = await page.evaluate(() => ({ ...(window as unknown as { __tardi: Tardi }).__tardi.renderer.camera }));
  // Drag towards the middle of the map (near an edge, the camera can't go further out).
  const mapW = await page.evaluate(() => (window as unknown as { __tardi: Tardi }).__tardi.state.terrain.w);
  const dir = before.x < mapW / 2 ? -1 : 1;
  await touch('touchStart', 300, 150);
  for (let i = 1; i <= 10; i++) await touch('touchMove', 300 + dir * i * 20, 150 + i * 5);
  await touch('touchEnd');
  const after = await page.evaluate(() => ({ ...(window as unknown as { __tardi: Tardi }).__tardi.renderer.camera }));
  expect(Math.abs(after.x - before.x)).toBeGreaterThan(50);

  await page.evaluate(() => (window as unknown as { __tardi: Tardi }).__tardi.input.command({ t: 'weapon', id: 'airstrike' }));
  await page.waitForTimeout(200);
  await touch('touchStart', 400, 120);
  await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __tardi: Tardi }).__tardi.state.turn.target)).not.toBeNull();
});
