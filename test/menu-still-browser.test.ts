/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The menu holds still while an act is taken (M22's third review, OR-47: as a hold began, an echo of what was done had
// been set above the telling and every row moved about 32 px, out from under the finger): pressed, and while the
// engine answers, every row of the four stands where it stood.
class Rows {
  static boxes(page: Page): Promise<string[]> {
    return page.evaluate(() => [...document.querySelectorAll('.glance [data-menu] .choice-row')].map(e => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
    }));
  }
  // Every frame the page draws from here on, kept by the page itself: whether the act was still being taken as it was
  // drawn (the stage busy), and where its rows stood. Read from outside at a few moments after the press, a page
  // answered sooner had been held to where the one before it stood.
  static watched(page: Page): Promise<void> {
    return page.evaluate(() => {
      const kept: { busy: boolean; rows: string[] }[] = [];
      (window as unknown as { drawn: typeof kept }).drawn = kept;
      const next = () => {
        kept.push({ busy: !!document.querySelector('.stage[aria-busy="true"], .stage[aria-busy=""]'),
          rows: [...document.querySelectorAll('.glance [data-menu] .choice-row')].map(e => {
            const r = e.getBoundingClientRect();
            return [r.x, r.y, r.width, r.height].map(Math.round).join();
          }) });
        if (kept.length < 600) { requestAnimationFrame(next); }
      };
      requestAnimationFrame(next);
    });
  }
  static drawn(page: Page): Promise<{ busy: boolean; rows: string[] }[]> {
    return page.evaluate(() => (window as unknown as { drawn: { busy: boolean; rows: string[] }[] }).drawn);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the menu while an act is taken', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-still-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`stands still at ${size.width}×${size.height}`, async () => {
      const { page, errors, driver: d } = await MonoBrowser.page(browser, size, { site, query: '?world=a1&origin=lost' });
      // A scripted life, which meets the wagoner and his cart on the causeway (MonoBrowser.scripted).
      await MonoBrowser.scripted(page, 'a1', 'kin'); await d.settle(); await d.enter();
      await page.waitForTimeout(800);
      // An act done where the company stands: one of the wagoner's cart's own (it neither talks nor goes anywhere),
      // which stands among the rows with nothing looked at first (OR-11130).
      const row = page.locator('.glance [data-menu] .choice-row[data-act^="origin__cart"]').first();
      expect(await row.count()).toBe(1);
      const before = await Rows.boxes(page), b = (await row.boundingBox())!;
      await Rows.watched(page);
      await page.mouse.move(b.x + 40, b.y + b.height / 2); await page.mouse.down();
      await page.mouse.up();
      await d.settle();
      const taken = (await Rows.drawn(page)).filter(x => x.busy);
      expect(taken.length).toBeGreaterThan(0);
      for (const { rows } of taken) { expect(rows).toEqual(before); }
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  }
});
