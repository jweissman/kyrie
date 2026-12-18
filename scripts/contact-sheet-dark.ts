/// <reference lib="dom" />
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// A new game set out on at once into the oubliette, its opening told apart as a player is told it (?opening): the
// lines told over the dark while the world was drawn, the reason's premise then Wenna's whisper, held as the
// opening's own pages until each is gone on from, over the dark (OR-10160), then the first place.
//   bun scripts/contact-sheets.ts --walks dark --sizes 1280x800,390x844
export class SheetDark {
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
      query: '?opening&origin=debt&stock=oubliette', reduced: run.reduced });
    page.setDefaultTimeout(60000);
    const cam = SheetWalks.camera(run, page, 'dark', driver);
    await cam.step('new', 'A new game: the making begun', async () => {
      await page.locator('button', { hasText: /New Game/ }).first().click();
      await page.locator('button', { hasText: /at once/ }).first().waitFor({ timeout: 120000 });
    });
    await page.locator('button', { hasText: /at once/ }).first().click();
    for (let n = 1; n <= 4 && !cam.broken; n++) {
      const up = await page.waitForSelector('.stage[data-mode="prologue"] .go-on:not([disabled]), .stage[data-mode="explore"]',
        { timeout: 150000 }).then(() => page.locator('.stage[data-mode="prologue"] .go-on').count()).catch(() => 0);
      if (!up) { break; }
      const at = await page.getAttribute('.prologue-page', 'data-beat');
      await cam.step(`page-${n}`, `The opening over the dark: its page ${n}`, () => page.waitForTimeout(1600));
      await page.click('.stage[data-mode="prologue"] .go-on');
      await page.waitForFunction(was => document.querySelector('.prologue-page')?.getAttribute('data-beat') !== was,
        at, { timeout: 30000 }).catch(() => undefined);
    }
    await cam.step('first', 'The first place, gone on to from the opening', () =>
      page.waitForSelector('.stage[data-mode="explore"]', { timeout: 60000 }));
    await page.close();
  }
}
