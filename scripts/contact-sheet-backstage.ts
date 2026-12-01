/// <reference lib="dom" />
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The backstage as a life newly set out first sees it (the owner's play, 1 December: Notes "incomprehensible", the
// character page busy and too spacey, the folio on dark glass): the first place, its notes and the character's page
// at once; then the notes again after a conversation has told the company something, and a note opened to its page
// (bun scripts/contact-sheets.ts --walks backstage --sizes 1366x650,390x844).
export class SheetBackstage {
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'backstage', d);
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
    await cam.step('heard', 'Someone here asked what they know', async () => {
      await d.talk();
      await page.locator('.surface .portraits .portrait').first().click();
      await d.settle();
      await d.pick(c => /^Ask/.test(c.label), 'a question');
      await d.away();
    });
    await cam.step('notes-after', 'Notes, a job heard of', () => d.mode('j'));
    await cam.step('notes-picked', 'Notes, a note opened to its page', async () => {
      await page.locator('.note-card').last().click();
      await d.settle();
    });
    await page.close();
  }
}
