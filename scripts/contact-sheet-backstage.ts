/// <reference lib="dom" />
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SheetHour } from './contact-sheet-hour';
import { PlacePages } from '../test/support/place-pages';

// The backstage as a life newly set out first sees it (the owner's play, 1 December: Notes "incomprehensible", the
// character page busy and too spacey, the folio on dark glass): the first place, its notes and the character's page
// at once; then the notes again after a conversation has told the company something (Bask's rats), the job heard of
// and one aim considered (bun scripts/contact-sheets.ts --walks backstage --sizes 1366x650,390x844).
export class SheetBackstage {
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'backstage', d), hour = new SheetHour(page, d, cam);
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await cam.step('opening', 'The first place, set out on at once', async () => {
      await page.click('[data-action="start"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
    await cam.step('notes', 'Notes, at the start', () => d.mode('j'));
    await cam.step('character', 'The character, at the start', () => d.mode('c'));
    await cam.step('carried', 'What is carried', () => d.mode('i'));
    await cam.step('log', 'The log', () => d.mode('h'));
    await page.keyboard.press('Escape'); await d.settle();
    await cam.step('heard', "Bask asked about the rats in the corn-store", async () => {
      const bask = '.glance ol.led [data-act="region__s2_merchant#talk"]';
      await hour.to('region__s2_green');
      if (await PlacePages.seek(page, bask, () => d.settle())) { await d.click(bask); } else {
        await d.talk(); await page.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait');
      }
      await d.settle();
      await d.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
      await d.away();
    });
    await cam.step('notes-after', 'Notes, a job heard of', () => d.mode('j'));
    await cam.step('notes-picked', 'Notes, an entry considered', async () => {
      await page.locator('[data-action="consider-aim"], [data-action="consider"]').last().click();
      await d.settle();
    });
    await page.close();
  }
}
