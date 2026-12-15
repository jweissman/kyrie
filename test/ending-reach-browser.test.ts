/// <reference lib="dom" />
// The end of a life keeps its rows in the window (OR-8770): its telling scrolls in its own room on the frame's slots
// (PageFrame), and the rows (Begin again, Back to the title) stand whole under it whatever the telling's length. At 390
// by 844 a death's telling had run Back to the title past the window's foot, the whole page one scroller (the hour's
// contact sheet, "Roger is dead"). A company lies down in the snow and a long ending is told
// (test/fixtures/probes/fallen-told). Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

describe.skipIf(!process.env.KYRIE_BROWSER)('the end of a life on the page', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-ending-'));
    await SiteBuild.site(site, { fixtures: true });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }, { width: 1366, height: 650 }]) {
    it(`keeps its rows whole in the window under a long telling, at ${size.width} by ${size.height}`, async () => {
      const { page, errors, driver } = await MonoBrowser.page(browser, size,
        { site, pointer: size.width < 900, query: '?campaign=test/fixtures/probes/fallen-told/probe.campaign.json' });
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      await driver.pick(c => /^Lie down in the snow/.test(c.label), 'lie down');
      await page.waitForSelector('[data-page="ending"] .ending-menu', { timeout: 60000 });
      await page.waitForTimeout(600);
      const read = await page.evaluate(() => {
        const rows = [...document.querySelectorAll<HTMLElement>('[data-page="ending"] [data-slot="menu"] button')];
        const told = document.querySelector<HTMLElement>('.ending-read')!;
        return { rows: rows.map(r => { const b = r.getBoundingClientRect();
          return { text: (r.textContent ?? '').trim(), whole: b.top >= -0.5 && b.bottom <= innerHeight + 0.5 && b.height > 0,
            under: b.top >= told.getBoundingClientRect().bottom - 0.5 }; }),
          scrolls: told.scrollHeight > told.clientHeight + 1, page: document.querySelector('#page')!.scrollHeight
            <= document.querySelector<HTMLElement>('#page')!.clientHeight + 1,
          title: !!document.querySelector('.ending-head .who')?.textContent };
      });
      // Both rows, whole in the window, under what is told; the head is drawn; the page itself never scrolls.
      expect(read.rows.map(r => r.text)).toEqual(['Back to the title']);
      expect(read.rows.filter(r => !r.whole || !r.under).map(r => r.text)).toEqual([]);
      expect(read.title).toBe(true);
      expect(read.page).toBe(true);
      // At a phone's size the telling is longer than its room, and scrolls in it.
      if (size.width < 900) { expect(read.scrolls).toBe(true); }
      // Back to the title taken where it stands, by the hand or the keys, leads to the title.
      const back = page.locator('[data-page="ending"] [data-slot="menu"] button', { hasText: 'Back to the title' });
      if (size.width < 900) { await back.tap(); } else { await back.click(); }
      await page.waitForSelector('[data-action="begin"], [data-row="begin"]', { timeout: 60000 });
      expect(errors).toEqual([]);
      await page.close();
    }, 180000);
  }
});
