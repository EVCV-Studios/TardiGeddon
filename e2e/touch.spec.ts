import { expect, test } from '@playwright/test';

type Aimer = { renderer: { camera: { x: number; y: number; zoom: number } }; state: { turn: { phase: string; aim: number; activeTardi: number }; tardis: { id: number; x: number; y: number }[] } };

type Tardi = { renderer: { camera: { x: number; y: number } }; state: { terrain: { w: number }; turn: { phase: string; target: { x: number; y: number } | null } }; input: { command: (c: unknown) => void } };

test('on a phone, dragging from the tardigrade aims, and the tip is then remembered', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  // The drag-to-aim choice opens by itself once; these tests are past it.
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragAimIntro', '1'));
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

test('on a phone, dragging the map scrolls it and a tap picks a target', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone', 'touch only');
  // The drag-to-aim choice opens by itself once; these tests are past it.
  await page.addInitScript(() => localStorage.setItem('tardigeddon.dragAimIntro', '1'));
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
