/// <reference lib="dom" />
import { MonoBrowser } from '../test/support/mono-browser';
import type { ChoiceShape } from '../test/support/mono-driver';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SetOut } from '../test/support/set-out';

// The backstage as a life newly set out first sees it (the owner's play, 1 December: Notes "incomprehensible", the
// character page busy and too spacey, the folio on dark glass): the first place, its notes and the character's page
// at once; then the notes again after a conversation has told the company something, and a note opened to its page
// (bun scripts/contact-sheets.ts --walks backstage --sizes 1366x650,390x844).
export class SheetBackstage {
  private static talks(c: ChoiceShape): boolean { return /#talk$/.test(c.id) && !c.disabled; }
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'backstage', d);
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await cam.step('opening', 'The first place, set out on at once', async () => {
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
    await cam.step('notes', 'Notes, at the start', () => d.mode('j'));
    await cam.step('character', 'The character, at the start', () => d.mode('c'));
    await cam.step('log', 'The log', () => d.mode('h'));
    await page.keyboard.press('Escape'); await d.settle();
    await cam.step('heard', 'Someone here asked what they know', async () => {
      // The first place has no one in it: the way on is taken, then the first person there is turned to and asked the
      // first thing there is to ask.
      if (!(await d.offered()).some(SheetBackstage.talks)) { await d.pick(c => /^(exit|travel):/.test(c.id) && !c.disabled, 'the way on'); }
      await d.pick(SheetBackstage.talks, 'someone here');
      await d.pick(c => !/#(leave|back)$/.test(c.id) && !c.disabled, 'a question');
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
