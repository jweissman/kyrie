/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The title, its name and its ways in and nothing else (the owner, 27 December: "a very simple layout, it's currently
// too noisy and chaotic"; OR-12571, DR-484): the name over the ways in, one column about the window's middle, one way
// in or two, in the painted page and the Spectrum alike; the rail's marks at the corner, the embers under the words.
// Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('the title, its name and its ways in', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-title-restraint-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const [w, h] of [[1280, 800], [1366, 650], [390, 844], [844, 390]] as const) {
    it(`has its name over its ways in and nothing else at ${w}×${h}`, async () => {
      for (const dress of ['painted', 'spectrum'] as const) {
        const { page, errors } = await MonoBrowser.page(browser, { width: w, height: h },
          { site, query: `?render=${dress}` });
        const at = dress === 'painted' ? { root: '.title-page', name: '.title-menu .mark', row: '.title-menu .way-in' }
          : { root: '.zx.named', name: '.zx-title', row: '.zx-rows .zx-row' };
        await page.waitForSelector(at.row, { timeout: 120000 });
        await page.waitForTimeout(800);
        const t = await page.evaluate(at => {
          const box = (r: DOMRect) => ({ x: r.x, y: r.y, w: r.width, h: r.height });
          const name = document.createRange(); name.selectNodeContents(document.querySelector(at.name)!);
          const rows = [...document.querySelectorAll(at.row)].map(e => box(e.getBoundingClientRect()));
          // Every word drawn on the page, by its own box.
          const said: string[] = [], root = document.querySelector(at.root)!;
          const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const range = document.createRange(); range.selectNodeContents(n);
            const r = range.getBoundingClientRect(), of = n.parentElement!;
            const seen = of.checkVisibility({ visibilityProperty: true, opacityProperty: true });
            if (n.textContent!.trim() && r.width && seen) { said.push(n.textContent!.trim().toLowerCase()); }
          }
          return { name: box(name.getBoundingClientRect()), rows, said, view: { w: innerWidth, h: innerHeight } };
        }, at);
        expect([dress, t.said]).toEqual([dress, [dress === 'painted' ? 'westernesse.' : 'westernesse', 'new game']]);
        // The name inside the window and the largest thing on it; the ways in under it, each a touch's height.
        expect([t.name.x >= 8, t.name.x + t.name.w <= t.view.w - 8]).toEqual([true, true]);
        expect(t.name.w).toBeGreaterThan(Math.min(t.view.w * .42, 560) * .9);
        expect(t.name.y + t.name.h).toBeLessThanOrEqual(t.rows[0]!.y);
        expect(t.rows[0]!.h).toBeGreaterThanOrEqual(dress === 'painted' ? 40 : 16);
        // One column, about the window's middle.
        for (const b of [t.name, ...t.rows]) {
          expect(Math.abs(b.x + b.w / 2 - t.view.w / 2)).toBeLessThan(t.view.w * .02);
        }
        const last = t.rows.at(-1)!;
        expect(Math.abs((t.name.y + last.y + last.h) / 2 - t.view.h / 2)).toBeLessThan(t.view.h * .12);
        expect(errors).toEqual([]);
        await page.close();
      }
    }, 200000);
  }
});
