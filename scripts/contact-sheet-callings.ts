/// <reference lib="dom" />
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The callings as the owner asked for them on 29 November (OR-2512, OR-2513, OR-2514): the making on the reference
// country, every step pictured; at the calling's step its wheel, and each calling read, its note (OR-7190); the
// life made, and Change something, its review; then the encyclopedia: its four cards, each calling's page in the
// Callings chapter, the Wonders and the Perks.
//   bun scripts/contact-sheets.ts --walks title,callings --sizes 1280x800,390x844
export class SheetCallings {
  // The six offered (the cleric back, the owner, 13 December).
  static readonly five = ['warrior', 'mage', 'thief', 'cleric', 'monk', 'ranger'];
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=s0',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'callings', driver);
    if (await cam.step('first', 'Creation on the reference country: its first page', () =>
      page.waitForSelector('[data-mode="create"]', { timeout: 120000 }))) {
      await SheetCallings.making(cam, page);
    }
    await page.close();
    await SheetCallings.book(run);
  }
  private static async making(cam: SheetCamera, page: Page): Promise<void> {
    const seen = new Set<string>();
    for (let presses = 0; presses < 14 && !cam.broken; presses++) {
      const where = await page.getAttribute('.creation', 'data-page') ?? 'go';
      if (where === 'go' || seen.has(where)) { break; }
      seen.add(where);
      if (presses > 0) { await cam.shot(where, `Creation: ${where}`); }
      if (where === 'calling') { await SheetCallings.read(cam, page); await SheetCallings.shown(page, 'ranger'); }
      const pick = where === 'calling' ? '[data-option="ranger"]' : where === 'standing' ? '[data-option="hero"]'
        : '[data-option]:not([data-option="more"]):not(:disabled) >> nth=0';
      await MonoDriver.enter(page, pick);
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
        { timeout: 8000 }).catch(() => { cam.broken = true; });
    }
    await cam.step('ready', 'Creation: the life made, ready to set out', () => page.waitForSelector('[data-option="set-out"]'));
    await cam.step('review', 'Creation: Change something, the review of what was taken', () =>
      page.click('[data-option="change"]'));
  }
  // Each calling read at a press on its row: the wheel turned to it, its note under the rows (OR-7190), and the note
  // read to its foot.
  private static async read(cam: SheetCamera, page: Page): Promise<void> {
    for (const id of SheetCallings.five) {
      if (!await SheetCallings.shown(page, id)) { continue; }
      await page.click(`[data-option="${id}"]`);
      // Its note by its id where the page names one (the note beside the rows names none since OR-8367's frame).
      await page.waitForSelector(`[data-note="${id}"]`, { timeout: 3000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
      await cam.shot(`calling-${id}`, `Creation: the ${id} read from its row, the wheel turned to it, its note`);
      await page.evaluate(() => { const b = document.querySelector('.calling-note'); if (b) { b.scrollTop = b.scrollHeight; } });
      await cam.shot(`calling-${id}-end`, `Creation: the ${id}'s note, read to its foot`);
    }
  }
  // A calling's row brought into the menu: More… pressed until it shows, the rows being four a page (OR-8098).
  private static async shown(page: Page, id: string): Promise<boolean> {
    for (let turns = 0; turns < 4; turns++) {
      if (await page.locator(`[data-option="${id}"]`).count()) { return true; }
      if (!await page.locator('[data-option="more"]').count()) { return false; }
      await page.click('[data-option="more"]');
      await page.waitForTimeout(400);
    }
    return false;
  }
  private static at(site: string, file: string): string { return `file://${join(site, 'encyclopedia', file)}`; }
  private static async book(run: SheetRun): Promise<void> {
    const page = await run.browser.newPage({ viewport: run.size, ...run.reduced ? { reducedMotion: 'reduce' } : {} });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'callings'), at = SheetCallings.at.bind(null, run.site);
    await cam.step('encyclopedia', 'The encyclopedia: its four cards', () => page.goto(at('index.html')));
    for (const id of SheetCallings.five) {
      cam.broken = false;
      await cam.step(`entry-${id}`, `The encyclopedia: the ${id}'s page`, () => page.goto(at(`callings.html#class-${id}`)));
      await cam.step(`entry-${id}-end`, `The encyclopedia: the ${id}'s page, to its foot`, () => page.evaluate(i =>
        document.getElementById(`class-${i}`)?.scrollIntoView({ block: 'end' }), id));
    }
    for (const chapter of ['wonders', 'perks']) {
      cam.broken = false;
      await cam.step(`chapter-${chapter}`, `The encyclopedia: ${chapter}`, () => page.goto(at(`${chapter}.html`)));
    }
    await page.close();
  }
}
