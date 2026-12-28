/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { PlacePages } from '../test/support/place-pages';
import { Rail } from '../test/support/rail';
import { SheetHour } from './contact-sheet-hour';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SetOut } from '../test/support/set-out';

// The rail as the owner set it (27 November, late; OR-1880): in act I, at rest, the diamond dim beside the
// compass; the compass taken up (the ways within the hex); the shrine's tower climbed, its view told as words alone;
// and with the lenses had, one of them holding something, the rail unfolded by the engine's hint (Rail.unfolded).
//   bun scripts/contact-sheets.ts --walks rail --sizes 1280x800,390x844
export class SheetRail {
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1&origin=wanderer',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'rail', d), hour = new SheetHour(page, d, cam);
    await cam.step('rest-act-i', 'Act I at rest: the diamond dim, the compass', async () => {
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
    // A page after the four (OR-8724): Back the last of its rows, the rail without it; then back to the four by it.
    // The four turn on to no page of their own (menu-items.md rule 4), so it is turned to by its command: the walk had
    // looked for the control since taken away, and nothing after it had been pictured.
    await cam.step('page-turned', 'A page after the four: Back the fourth row, none on the rail', async () => {
      await page.evaluate(() => (window as unknown as { kyrieMono: { act(c: string, s: string): void } }).kyrieMono
        .act('focus:page:1', 'The page after'));
      await page.waitForSelector('ol.led [data-choice="place:back"]'); await d.settle();
      await page.locator('ol.led [data-choice="place:back"]').first().scrollIntoViewIfNeeded();
    });
    const back = page.locator('ol.led [data-choice="place:back"]').first();
    if (await back.count()) { await back.click(); await d.settle(); }
    // A thing of several acts looked at (OR-9300): asked in place of the four in the one frame, its words over them,
    // Back the last of them.
    await cam.step('thing', 'A thing looked at: its words, its acts and Back, in the one frame', async () => {
      await page.locator('ol.led [data-choice$="#look"]').first().click(); await d.settle();
      await page.waitForSelector('ol.led [data-choice="place:back"]');
    });
    await d.away();
    // Yourself pressed (the person lens's page): its one glyph lit, its rows, Back to the four.
    await cam.step('yourself', 'Yourself pressed: the person lens\'s page, its glyph on', async () => {
      await SheetRail.yourself(page, d);
    });
    // Look opened over Yourself's page: one lens on, Look's mark pressed and Yourself's not (OR-9216); the diamond lit
    // by the pips of the lenses it folds (OR-9215).
    await cam.step('yourself-look', 'Look opened over Yourself: one lens on, the diamond by its lenses\' pips', async () => {
      const look = page.locator('.scene-rail .rail-mark.opens-look').first();
      if (!await look.isVisible()) { await page.locator('[data-action="lenses"]').first().click(); await d.settle(); }
      if (await look.isVisible()) { await look.click(); await d.settle(); }
    });
    await page.keyboard.press('Escape'); await d.settle();
    await SheetRail.yourself(page, d).catch(SheetHour.none);
    await cam.step('compass', 'The compass taken up: the ways within the hex', () => SheetRail.compass(page, d));
    await page.keyboard.press('Escape'); await d.settle();
    await cam.step('climb', 'The shrine\'s tower climbed: what is seen, told as words', async () => {
      // Up from the approach to the landing, to the shrine, its tower climbed, each as a player chooses it.
      for (const way of [/^exit:region__s1_green/, /^exit:region__s1_shrine/]) {
        await d.pick(c => way.test(c.id), String(way));
      }
      // The tower wherever the place's one menu and its lenses hold it, and its climb on its own page.
      for (const row of ['ol.led li:has-text("tower") button', 'ol.led li:has-text("Climb") button']) {
        if (!await PlacePages.seek(page, row, () => d.settle())) { continue; }
        await page.locator(row).first().click(); await d.settle();
      }
    });
    await cam.step('lenses-had', 'The lenses had: the rail unfolded where one of them holds something', async () => {
      await page.evaluate(() => (window as unknown as { kyrieMono: { earn(): Promise<void> } }).kyrieMono.earn());
      await d.settle();
      await hour.to('region__s1_green');
    });
    await page.close();
  }
  // Yourself pressed, folded behind the diamond at rest or out on the rail (Rail).
  private static async yourself(page: Page, d: MonoDriver): Promise<void> {
    await Rail.click(page, `.scene-rail ${PlacePages.self}`); await d.settle();
  }
  // The compass's mark pressed, where it stands; else the places lens's, as before the compass was a tool of its own.
  private static async compass(page: Page, d: MonoDriver): Promise<void> {
    const mark = await page.locator('[data-action="compass"]').count() ? '[data-action="compass"]' : '.rail-mark.opens-go';
    if (await page.locator(mark).count()) { await page.click(mark); }
    await d.settle();
  }
}
