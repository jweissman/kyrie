/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The first pages of a life in the dress a new player is given (the Spectrum: ReaderOptions.usual), its lit row taken
// eleven times. The hour's walk is the painted page's (MonoBrowser.page asks for it), and so a first page that opened
// partway down its story was on no sheet of the page most players see (OR-12349).
//   bun scripts/contact-sheets.ts --walks played --sizes 1280x800,390x844
export class SheetPlayed {
  static readonly life = { campaign: 'world', seed: 'a1', party: [{ name: 'Nest', raceId: 'human', classId: 'warrior' }] };
  static readonly presses = 11;
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
      query: '?world=a1&render=spectrum', reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'played', driver);
    await cam.step('first', 'The first page, in the default dress', async () => {
      await page.waitForFunction('"kyrieMono" in window', null, { timeout: 120000 });
      await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(SheetPlayed.life)})`);
      await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
    });
    for (let i = 1; i <= SheetPlayed.presses && !cam.broken; i++) {
      const taken = await SheetPlayed.lit(page);
      await cam.step(`press-${i}`, `Pressed: ${taken}`, async () => {
        await driver.key('Enter');
        await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
      });
    }
    await page.close();
  }
  // The words of the row the next press takes.
  private static async lit(page: Page): Promise<string> {
    const row = page.locator('.zx-row.lit').first();
    return await row.count() ? (await row.innerText()).split('\n').filter(Boolean)[0]!.trim() : 'the page, to go on';
  }
}
