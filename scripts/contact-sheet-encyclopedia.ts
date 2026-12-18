/// <reference lib="dom" />
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { EncyclopediaBooks } from '../src/handbook/encyclopedia-books';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The encyclopedia as three books on the books' parchment (OR-8503, OR-8507; before them OR-7170, OR-7171, OR-7175):
// the game's own books from the title's mark, the question and a book's subjects as cards, the callings and a calling's
// page, painted and in the Spectrum; then the books apart: the question, a book's subjects and index, a calling's
// page, a creature's plate printed in ink, an item's kind (the rings), and every chapter's opening (OR-7811).
//   bun scripts/contact-sheets.ts --walks encyclopedia --sizes 1280x800,390x844
export class SheetEncyclopedia {
  static readonly renders = ['painted', 'spectrum'] as const;
  static readonly apart: [string, string, string][] = [['question', 'index.html', 'The encyclopedia apart: which book'],
    ['handbook', 'players.html', 'The Player\'s Handbook apart: its subjects, then its index'],
    ['handbook-index', 'players.html#contents-head', 'The Player\'s Handbook apart: its index, every part by its emblem'],
    ['bestiary', 'bestiary.html', 'The Bestiary apart: its subjects'],
    ['referee', 'referee.html', 'The Referee\'s Guide apart: its subjects'],
    ['calling', 'callings.html?entry=class-warrior', 'The encyclopedia: a calling\'s page'],
    ['creature', 'creatures.html?entry=species-tyrant', 'The encyclopedia: a creature, its plate whole'],
    ['spell', 'magic.html?entry=ability-charm', 'The encyclopedia: a spell, its facts first'],
    ['ancestry', 'peoples.html?entry=ancestry-elf', 'The encyclopedia: an ancestry, its stat block and one account'],
    ['order', 'creatures.html#species-beast', 'The encyclopedia: an order of creatures by its emblem'],
    ['items', 'arms.html#wonders-kept-items-ring', 'The encyclopedia: a kind of thing of power, the rings'],
    ['weapons', 'arms.html#weapons', 'The encyclopedia: the weapons, each variant under its base'],
    ['wonders', 'wonders.html', 'The encyclopedia: the wonders, by their kinds'],
    ['wonder', 'wonders.html?entry=wonder-celestial-observatory', 'The encyclopedia: a wonder, read on its own'],
    ['weapon', 'arms.html?entry=item-battleaxe', 'The encyclopedia: a weapon, read on its own'],
    ['people', 'peoples.html?entry=species-locatah', 'The encyclopedia: a people met abroad, the Locatah'],
    ['lives', 'lives.html#backgrounds', 'The encyclopedia: the kinds of life, each glyph on its name (OR-9991)'],
    ['skills', 'lives.html#skills', 'The encyclopedia: the skills as one table under SKILLS (OR-9991)'],
    ['dragon', 'creatures.html?entry=species-dragon', 'The encyclopedia: the dragon read, never its group (OR-10101)'],
    ['peek', 'peoples.html?entry=ancestry-elf', 'The encyclopedia: a wikilink hovered, its entry\'s head (OR-9990)']];
  // A step whose wikilink is hovered once the page is read, its peek shown under it (OR-9990).
  static readonly hovered: Record<string, string> = { peek: 'a.wikilink[href*="tongue-quenya"]' };
  private static chapterShots(): [string, string, string][] {
    return EncyclopediaBooks.books.flatMap(b => b.chapters.filter(id => id !== 'wonders').map((id): [string, string, string] =>
      [`chapter-${id}`, `${id}.html`, `The encyclopedia: ${EncyclopediaBooks.title(id)} opens`]));
  }
  static async walk(run: SheetRun): Promise<void> {
    for (const render of SheetEncyclopedia.renders) { await SheetEncyclopedia.book(run, render); }
    const page = await run.browser.newPage({ viewport: run.size, ...run.reduced ? { reducedMotion: 'reduce' } : {} });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'encyclopedia');
    for (const [id, href, said] of [...SheetEncyclopedia.apart, ...SheetEncyclopedia.chapterShots()]) {
      cam.broken = false;
      await cam.step(id, said, async () => {
        await page.goto(`file://${join(run.site, 'encyclopedia', href)}`);
        if (href.includes('?entry=')) {
          await page.locator('main article h1').waitFor();
        }
        const hover = SheetEncyclopedia.hovered[id];
        if (hover) { await page.locator(hover).first().hover(); await page.locator('#peek:not([hidden])').waitFor(); }
        await page.evaluate(() => document.fonts.ready);
      });
    }
    await page.close();
  }
  // The one encyclopedia from the title's mark (the owner, 14 December: its rail, its front door, its chapters at
  // once): pressed, it opens apart at its front door, which is shot as it opens.
  private static async book(run: SheetRun, render: string): Promise<void> {
    const { page } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: `?render=${render}`,
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `encyclopedia-${render}`);
    let opened: Page | undefined;
    await cam.step('books', `The title's mark opens the encyclopedia apart (${render})`, async () => {
      await page.waitForTimeout(2500);
      const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => undefined);
      await SheetEncyclopedia.press(page, '[data-action="encyclopedia"], [data-row="encyclopedia"]');
      opened = await popup;
      await opened?.setViewportSize(run.size);
      await opened?.waitForLoadState().catch(() => undefined);
      const shot = join(run.out, SheetWalks.label(run), `encyclopedia-${render}-opened.png`);
      await opened?.screenshot({ path: shot });
    });
    await opened?.close();
    await page.close();
  }
  private static async press(page: Page, selector: string): Promise<void> {
    const at = page.locator(selector).first();
    await at.click();
  }
}
