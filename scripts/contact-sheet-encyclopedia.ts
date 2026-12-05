/// <reference lib="dom" />
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The encyclopedia organised by the owner's emblems (doc/design/encyclopedia-architecture.md; OR-7170, OR-7171,
// OR-7175): the game's own book from the title's mark, its four cards each by its emblem, the callings and a calling's
// page, painted and in the Spectrum; then the book apart: its contents, a calling's page, a creature's plate (one of
// menagerie viii's, keyed by its deeper ground, never faded) and an item's kind, the rings.
//   bun scripts/contact-sheets.ts --walks encyclopedia --sizes 1280x800,390x844
export class SheetEncyclopedia {
  static readonly renders = ['painted', 'spectrum'] as const;
  static readonly apart: [string, string, string][] = [['contents', 'index.html', 'The encyclopedia: its contents'],
    ['contents-parts', 'index.html#contents-head', 'The encyclopedia: its contents, every part by its emblem'],
    ['calling', 'callings.html#class-warrior', 'The encyclopedia: a calling\'s page'],
    ['creature', 'creatures.html#species-tyrant', 'The encyclopedia: a creature, its plate whole'],
    ['order', 'creatures.html#species-beast', 'The encyclopedia: an order of creatures by its emblem'],
    ['items', 'arms.html#wonders-kept-items-ring', 'The encyclopedia: a kind of thing of power, the rings'],
    ['weapons', 'arms.html#weapons', 'The encyclopedia: the weapons, each variant under its base'],
    ['wonders', 'wonders.html', 'The encyclopedia: the wonders, by their kinds'],
    ['people', 'peoples.html#species-locatah', 'The encyclopedia: a people met abroad, the Locatah']];
  static async walk(run: SheetRun): Promise<void> {
    for (const render of SheetEncyclopedia.renders) { await SheetEncyclopedia.book(run, render); }
    const page = await run.browser.newPage({ viewport: run.size, ...run.reduced ? { reducedMotion: 'reduce' } : {} });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'encyclopedia');
    for (const [id, href, said] of SheetEncyclopedia.apart) {
      cam.broken = false;
      await cam.step(id, said, async () => {
        await page.goto(`file://${join(run.site, 'encyclopedia', href)}`); await page.waitForTimeout(600);
      });
    }
    await page.close();
  }
  // The game's book from the title's mark: the four, the callings, a calling's page.
  private static async book(run: SheetRun, render: string): Promise<void> {
    const { page } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: `?render=${render}`,
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `encyclopedia-${render}`);
    if (!await cam.step('four', `The book's four, each by its emblem (${render})`, async () => {
      await page.waitForTimeout(2500);
      await SheetEncyclopedia.press(page, '[data-action="encyclopedia"], [data-row="encyclopedia"]');
      await page.waitForSelector('[data-mode="book"], [data-book]', { timeout: 15000 }).catch(() => undefined);
      await page.waitForTimeout(900);
    })) { await page.close(); return; }
    await cam.step('callings', `The book: the callings (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="callings"], [data-row="callings"]'); await page.waitForTimeout(900);
    });
    await cam.step('calling', `The book: a calling's page (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="warrior"], [data-row="warrior"]'); await page.waitForTimeout(900);
    });
    await page.close();
  }
  private static async press(page: Page, selector: string): Promise<void> {
    const at = page.locator(selector).first();
    await at.click();
  }
}
