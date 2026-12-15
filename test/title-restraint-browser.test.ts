/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The title, restrained (the owner's play, 2 December: "The buttons are too large. The title page needs greater
// restraint, elegance and compositional balance … It may benefit from a purely graphic emblem or sigil at the top";
// OR-7192): its ways in within a size budget (a touch's height and no more, their words the name's own small type and
// a little more, a narrow column), the sigil at the column's head over the name, at its left edge, and the whole a
// composition about the window's middle. Since the owner's of 17 December the title is heroic (OR-8688, superseding the
// restraint of 2 December for it): the name huge across the middle, the sigil above it, the ways in a large rack
// centred under it; what is held of the restraint is the composition, a touch's height at least, and the sigil
// small at the head (OR-8672). Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('the title, heroic and composed', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-title-restraint-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const [w, h] of [[1280, 800], [1366, 650], [390, 844]] as const) {
    it(`keeps its ways in a centred rack at ${w}×${h}, under its name and sigil`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, { width: w, height: h }, { site, query: '' });
      await page.waitForSelector('.title-menu .way-in', { timeout: 120000 });
      await page.waitForTimeout(800);
      const t = await page.evaluate(() => {
        const box = (e: Element | null) => { const r = e!.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height }; };
        const row = document.querySelector('.title-menu .way-in')!, label = row.querySelector('.row-label')!;
        return { row: box(row), size: parseFloat(getComputedStyle(label).fontSize),
          sigil: document.querySelector('.title-sigil svg') ? box(document.querySelector('.title-sigil svg')) : undefined,
          mark: box(document.querySelector('.title-menu .mark')), menu: box(document.querySelector('.title-menu ul')),
          view: { w: innerWidth, h: innerHeight } };
      });
      // A touch's height and no more; its words no larger than the name's type and a little; a narrow column.
      expect(t.row.h).toBeGreaterThanOrEqual(40);
      // The rack centred under the name, inside the window.
      expect(Math.abs(t.row.x + t.row.w / 2 - t.view.w / 2)).toBeLessThan(1);
      expect(t.row.w).toBeLessThanOrEqual(t.view.w);
      // The sigil at the head: over the name, centred over it, small.
      expect(t.sigil).toBeDefined();
      expect(t.sigil!.y + t.sigil!.h).toBeLessThanOrEqual(t.mark.y);
      expect(Math.abs(t.sigil!.x + t.sigil!.w / 2 - t.view.w / 2)).toBeLessThan(2);
      expect(t.sigil!.h).toBeLessThanOrEqual(48);
      // One composition about the window's middle, from the sigil to the last way in.
      const top = t.sigil!.y, bottom = t.menu.y + t.menu.h;
      expect(Math.abs((top + bottom) / 2 - t.view.h / 2)).toBeLessThan(t.view.h * 0.1);
      expect(errors).toEqual([]);
      await page.close();
    }, 200000);
  }
});
