/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// A toast never moves the rows (OR-9681; DR-320, DR-319), full, empty or longer than its line, at a desk and a phone:
// in a place its line is kept in the head; in a talk over the replies, and there seen, though the page is scrolled to
// what was said last; on the Spectrum over the rows, in a box that stands on the screen's foot.
// KYRIE_TOAST_SHOTS: a directory for a picture of each with the long line in it, for looking at.
class Lines {
  static readonly short = '+14 coin · +22 experience each';
  static readonly long = 'Gave up a flask of lamp oil and two bone combs · +22 experience each · 3 notes in the Book';
  static boxes(page: Page, of: string): Promise<number[][]> {
    return page.evaluate(q => [...document.querySelectorAll(q)].map(e => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height];
    }), of);
  }
  // How far any row's box moved, in pixels: one laid out at 559.25 is read a hair to either side of it, still.
  static moved(a: number[][], b: number[][]): number {
    return a.length !== b.length ? Infinity
      : Math.max(...a.flatMap((box, i) => box.map((n, k) => Math.abs(n - b[i]![k]!))));
  }
  static async say(page: Page, text: string): Promise<void> {
    await page.evaluate(t => { document.querySelector('[data-id="toasts"]')!.textContent = t; }, text);
    await page.waitForTimeout(300);
  }
  // The rows with nothing said, with a line and with a long one; and where the long one stands in the window, whole.
  static async still(page: Page, rows: string, name: string): Promise<void> {
    await Lines.say(page, '');
    const empty = await Lines.boxes(page, rows);
    expect(empty.length).toBeGreaterThan(0);
    for (const text of [Lines.short, Lines.long]) {
      await Lines.say(page, text);
      expect(Lines.moved(await Lines.boxes(page, rows), empty)).toBeLessThan(0.2);
    }
    if (process.env.KYRIE_TOAST_SHOTS) { await page.screenshot({ path: join(process.env.KYRIE_TOAST_SHOTS, `${name}.png`) }); }
    expect(await page.evaluate(() => {
      const e = document.querySelector<HTMLElement>('[data-id="toasts"]')!, r = e.getBoundingClientRect();
      return { seen: r.top >= 0 && r.bottom <= innerHeight, cut: e.scrollWidth > e.clientWidth + 1 };
    })).toEqual({ seen: true, cut: false });
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('a toast on the page', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-toasts-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`moves no row at ${size.width}×${size.height}, in a place or a talk`, async () => {
      const { page, errors, driver: d } = await MonoBrowser.page(browser, size, { site, query: '?world=a1&origin=lost' });
      await MonoBrowser.scripted(page, 'a1', 'kin'); await d.settle(); await d.enter();
      await page.waitForTimeout(800);
      await Lines.still(page, '.glance [data-menu] .choice-row', `place-${size.width}`);
      await d.pick(c => /#talk$/.test(c.id), 'someone to talk to');
      await d.pick(c => !/#(leave|back)$/.test(c.id) && !c.disabled, 'something said');
      await page.waitForTimeout(800);
      await Lines.still(page, '.talk .answer .choice-row', `talk-${size.width}`);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
    it(`moves no row at ${size.width}×${size.height} on the Spectrum`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '?world=s0&render=spectrum' });
      await MonoBrowser.scripted(page, 's0');
      await page.waitForSelector('.zx-toast', { state: 'attached', timeout: 60000 });
      await page.waitForTimeout(800);
      await Lines.still(page, '.zx-row', `spectrum-${size.width}`);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  }
});
