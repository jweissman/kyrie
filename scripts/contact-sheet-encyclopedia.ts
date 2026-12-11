/// <reference lib="dom" />
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The encyclopedia as three books on the books' parchment (OR-8503, OR-8507; before them OR-7170, OR-7171, OR-7175):
// the game's own books from the title's mark, the question and a book's subjects as cards, the callings and a calling's
// page, painted and in the Spectrum; then the books apart: the question, a book's subjects and index, a calling's
// page, a creature's plate printed in ink, an item's kind (the rings).
//   bun scripts/contact-sheets.ts --walks encyclopedia --sizes 1280x800,390x844,1920x1080
export class SheetEncyclopedia {
  static readonly renders = ['painted', 'spectrum'] as const;
  static readonly apart: [string, string, string][] = [['question', 'index.html', 'The encyclopedia apart: which book'],
    ['handbook', 'players.html', 'The Player\'s Handbook apart: its subjects, then its index'],
    ['handbook-index', 'players.html#contents-head', 'The Player\'s Handbook apart: its index, every part by its emblem'],
    ['bestiary', 'bestiary.html', 'The Bestiary apart: its subjects'],
    ['calling', 'callings.html#class-warrior', 'The encyclopedia: a calling\'s page'],
    ['creature', 'creatures.html#species-tyrant', 'The encyclopedia: a creature, its plate whole'],
    ['spell', 'magic.html#ability-charm', 'The encyclopedia: a spell, its facts first (the owner\'s OSR manual)'],
    ['ancestry', 'peoples.html#ancestry-elf', 'The encyclopedia: an ancestry, its stat block and one account'],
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
  // The game's books from the title's mark (OR-8503): the question, a book's subjects, the callings and a calling's
  // page; the referee's guide shut and then open once a life has gone past its first few scenes.
  private static async book(run: SheetRun, render: string): Promise<void> {
    const { page } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: `?render=${render}`,
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `encyclopedia-${render}`);
    if (!await cam.step('books', `The encyclopedia asks which book (${render})`, async () => {
      await page.waitForTimeout(2500);
      await SheetEncyclopedia.press(page, '[data-action="encyclopedia"], [data-row="encyclopedia"]');
      await page.waitForSelector('[data-mode="book"], [data-book]', { timeout: 15000 }).catch(() => undefined);
      await page.waitForTimeout(900);
    })) { await page.close(); return; }
    await cam.step('players', `The Player's Handbook: its subjects as cards (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="players"], [data-row="players"]'); await page.waitForTimeout(900);
    });
    await cam.step('callings', `The book: the callings (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="callings"], [data-row="callings"]'); await page.waitForTimeout(900);
    });
    await cam.step('calling', `The book: a calling's page (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="class-warrior"], [data-row="class-warrior"]');
      await page.waitForTimeout(900);
    });
    // The ancestries and the perks in the frame too (OR-2901): each chapter and a page of it, back by the handbook;
    // painted alone, since the Spectrum pages a book's subjects four at a time and these stand under More.
    for (const [chapter, thing, said] of render === 'painted' ? SheetEncyclopedia.chapters : []) {
      await cam.step(chapter, `The book: the ${said} (${render})`, async () => {
        await SheetEncyclopedia.back(page, 2, render);
        await SheetEncyclopedia.press(page, `[data-action="${chapter}"], [data-row="${chapter}"]`); await page.waitForTimeout(900);
      });
      await cam.step(`${chapter}-page`, `The book: a page of the ${said} (${render})`, async () => {
        await SheetEncyclopedia.press(page, `[data-action="${thing}"], [data-row="${thing}"]`); await page.waitForTimeout(900);
      });
    }
    await cam.step('seasoned', `The books once a life has gone past its first few scenes (${render})`, async () => {
      await page.evaluate(() => { localStorage.setItem('kyrie.books.seasoned', '1'); });
      await SheetEncyclopedia.back(page, 3, render); await page.waitForTimeout(900);
    });
    await cam.step('referee', `The Referee's Guide: its subjects (${render})`, async () => {
      await SheetEncyclopedia.press(page, '[data-action="referee"], [data-row="referee"]'); await page.waitForTimeout(900);
    });
    // Every entity its own page (OR-8504): the Bestiary's creatures by their orders, the beasts, the rat's own page.
    for (const [id, said, back] of render === 'painted' ? SheetEncyclopedia.entity : []) {
      await cam.step(`entity-${id}`, `${said} (${render})`, async () => {
        if (back) { await SheetEncyclopedia.back(page, back, render); }
        await SheetEncyclopedia.press(page, `[data-action="${id}"], [data-row="${id}"]`); await page.waitForTimeout(1200);
      });
    }
    await page.close();
  }
  static readonly entity: [string, string, number][] = [['bestiary', 'The Bestiary: its subjects', 1],
    ['creatures', 'The creatures, by their orders', 0], ['species-beast', 'The beasts', 0],
    ['species-rat', 'A creature\'s own page: the rat, its plate in ink', 0]];
  static readonly chapters: [string, string, string][] = [['peoples', 'ancestry-elf', 'ancestries'],
    ['perks', 'trait-haggler', 'perks']];
  // Back by the page's own way back, so many times (a thing's page to its chapter, its chapter to the four); on the
  // Spectrum by its key, Escape, as its rows are paged four at a time and the way back may stand under More.
  private static async back(page: Page, times: number, render: string): Promise<void> {
    for (let n = 0; n < times; n++) {
      if (render === 'spectrum') { await page.keyboard.press('Escape'); } else {
        await SheetEncyclopedia.press(page, '[data-action="back"], [data-row="back"]');
      }
      await page.waitForTimeout(600);
    }
  }
  private static async press(page: Page, selector: string): Promise<void> {
    const at = page.locator(selector).first();
    await at.click();
  }
}
