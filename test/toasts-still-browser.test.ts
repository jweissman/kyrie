/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// A toast never moves the rows (OR-9681; DR-320, DR-319): its line is kept in the head, full or empty, so that every
// row stands to the pixel where it stood with nothing said, whatever is said, and the head's own lines with it.
class Lines {
  static boxes(page: Page, of: string): Promise<string[]> {
    return page.evaluate(q => [...document.querySelectorAll(q)].map(e => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height].map(n => n.toFixed(1)).join(',');
    }), of);
  }
  static say(page: Page, text: string): Promise<void> {
    return page.evaluate(t => { document.querySelector('[data-id="toasts"]')!.textContent = t; }, text);
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('a toast on the page', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-toasts-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`moves no row at ${size.width}×${size.height}`, async () => {
      const { page, errors, driver: d } = await MonoBrowser.page(browser, size, { site, query: '?world=a1' });
      await MonoBrowser.scripted(page, 'a1', 'kin'); await d.settle(); await d.enter();
      await page.waitForTimeout(800);
      const rows = '.glance [data-menu] .choice-row', head = 'h1.place, .when, .stage-purse, [data-id="toasts"]';
      await Lines.say(page, '');
      const tops = async () => (await Lines.boxes(page, head)).map(b => b.split(',')[1]!);
      const empty = [await Lines.boxes(page, rows), await tops()];
      expect(empty[0]!.length).toBeGreaterThan(0);
      await Lines.say(page, '+14 coin · +22 experience each');
      await page.waitForTimeout(300);
      expect([await Lines.boxes(page, rows), await tops()]).toEqual(empty);
      // Longer than the line: it goes on under itself, and still no row moves.
      await Lines.say(page, 'Gave up a flask of lamp oil and two bone combs · +22 experience each · 3 notes in the Book');
      await page.waitForTimeout(300);
      expect(await Lines.boxes(page, rows)).toEqual(empty[0]!);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  }
});
