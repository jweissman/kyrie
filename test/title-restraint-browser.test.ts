/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The title, heroic and composed: the ways in a large rack centred under the name (the owner, 17 December, OR-8688), a
// touch's height at least; and since 28 December (OR-11138, DR-399) the plate at the head of them, the name and the
// rack each of the plate's own width, what the game is down its left side, inside the window, and none of it over
// another; the whole about the window's middle, one way in or two. Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('the title, heroic and composed', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-title-restraint-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const [w, h] of [[1280, 800], [1366, 650], [390, 844], [844, 390]] as const) {
    it(`keeps its plate, its name and its rack one column at ${w}×${h}, its line down the side`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, { width: w, height: h }, { site, query: '' });
      await page.waitForSelector('.title-menu .way-in', { timeout: 120000 });
      await page.waitForTimeout(800);
      const t = await page.evaluate(() => {
        const box = (e: Element | null) => { const r = e!.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height }; };
        const name = document.createRange(); name.selectNodeContents(document.querySelector('.title-menu .mark')!);
        const n = name.getBoundingClientRect();
        return { row: box(document.querySelector('.title-menu .way-in')), plate: box(document.querySelector('.title-plate .plate')),
          name: { x: n.x, y: n.y, w: n.width, h: n.height }, line: box(document.querySelector('.title-line')),
          menu: box(document.querySelector('.title-menu ul')), view: { w: innerWidth, h: innerHeight } };
      });
      expect(t.row.h).toBeGreaterThanOrEqual(40);
      // One column, centred: the rack the plate's own width, the name within it and nearly as wide.
      expect(Math.abs(t.plate.x + t.plate.w / 2 - t.view.w / 2)).toBeLessThan(1);
      expect([Math.abs(t.row.x - t.plate.x) < 1, Math.abs(t.row.w - t.plate.w) < 1]).toEqual([true, true]);
      expect(t.name.w).toBeLessThanOrEqual(t.plate.w);
      expect(t.name.w).toBeGreaterThan(t.plate.w * 0.9);
      // The plate over the name, the name over the rack.
      expect(t.plate.y + t.plate.h).toBeLessThanOrEqual(t.name.y);
      expect(t.name.y + t.name.h).toBeLessThanOrEqual(t.menu.y);
      // The line at the plate's left, from its top, inside the window.
      expect(t.line.x + t.line.w).toBeLessThanOrEqual(t.plate.x);
      expect([t.line.x >= 0, Math.abs(t.line.y - t.plate.y) < 1]).toEqual([true, true]);
      // One composition about the window's middle, from the plate to the last way in.
      const top = t.plate.y, bottom = t.menu.y + t.menu.h;
      expect(Math.abs((top + bottom) / 2 - t.view.h / 2)).toBeLessThan(t.view.h * 0.12);
      expect(errors).toEqual([]);
      await page.close();
    }, 200000);
  }
});
