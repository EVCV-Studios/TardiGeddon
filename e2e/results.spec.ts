import { devices, expect, test } from '@playwright/test';

// The results after a match, on a phone: who won and the buttons are always on
// the screen. (The box used to be taller than a phone on its side, and opened
// scrolled down to "Rematch", with the winner off the top.)

// In the "screens" project (many sizes, run last), so it sets the phone itself.
test.use({ ...devices['Pixel 7 landscape'] });

type Match = {
  state: { turn: { phase: string }; tardis: { team: number; alive: boolean; hp: number }[] };
  stats: { teams: { damage: number; popped: number; bestTurn: number; shots: number }[] };
  recorder: { winningShot: () => unknown };
  medals: { earned: { team: number; id: string }[] };
  input: { command: (c: unknown) => void };
  hud: { showProgress: (gain: number, now: object, before: object) => void };
};

/** Landscape phones from the smallest up (some with the browser's bars showing). */
const SCREENS = [[640, 300], [667, 331], [740, 312], [750, 342], [844, 390], [932, 430]] as const;

for (const [lang, teams] of [['en', 4], ['de', 2], ['pt-BR', 2], ['ja', 10]] as const) {
  test(`the winner and the buttons are on the screen after a match (${lang}, ${teams} teams)`, async ({ page }) => {
    test.setTimeout(150_000); // the game draws slowly on CI
    await page.addInitScript(() => localStorage.setItem('tardigeddon.dragThrowIntro', '1'));
    await page.goto(`/?autostart=cpu&players=${teams}&seed=3&lang=${lang}`);
    await page.waitForFunction(() => (window as unknown as { __tardi?: Match }).__tardi?.state.turn.phase === 'aim', undefined, { timeout: 30_000 });
    await page.evaluate(() => {
      const m = (window as unknown as { __tardi: Match }).__tardi;
      // Everything the results can show: numbers, a medal, XP, Today, and all four buttons.
      Object.assign(m.stats.teams[0], { damage: 120, popped: 3, bestTurn: 60, shots: 9 });
      m.recorder.winningShot = () => [];
      m.medals.earned.push({ team: 0, id: 'owngoal' });
      for (const t of m.state.tardis) if (t.team !== 0) Object.assign(t, { alive: false, hp: 0 });
      m.input.command({ t: 'skip' });
    });
    await page.waitForSelector('.gameover-box', { timeout: 30_000 });
    await page.evaluate(() => (window as unknown as { __tardi: Match }).__tardi.hud.showProgress(45, { level: 7, into: 120, need: 300 }, { level: 7, into: 75, need: 300 }));
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const at = `${width}×${height}`;
      const off = await page.evaluate(() => {
        const bad: string[] = [];
        for (const sel of ['.gameover-box', '.gameover-box h1', '.gameover-tools .hud-btn', '.gameover-go .big-btn']) {
          const all = [...document.querySelectorAll(sel)];
          if (!all.length) bad.push(`${sel} missing`);
          for (const e of all) {
            const r = e.getBoundingClientRect();
            if (r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.height < 20) bad.push(`${sel} ${e.textContent?.slice(0, 30)}`);
          }
        }
        // The middle starts at its top, with room to read it, and the numbers fit across.
        const body = document.querySelector('.gameover-body')!;
        if (body.scrollTop !== 0) bad.push('scrolled down');
        if (body.clientHeight < 100) bad.push(`only ${body.clientHeight}px for the numbers`);
        const stats = document.querySelector('.gameover-stats')!;
        if (stats.scrollWidth > stats.clientWidth + 1) bad.push(`numbers too wide: ${stats.scrollWidth} in ${stats.clientWidth}`);
        return bad;
      });
      expect(off, at).toEqual([]);
    }
  });
}
