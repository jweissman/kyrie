/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { CharacterCompanies } from '../test/support/character-companies';
import { PlacePages } from '../test/support/place-pages';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The character's page, the kernel of the game (the owner, 4 December: "the information architecture and layout and
// composition of the character page could use work … party member's portraits are aligned with their containers"):
// a company of one at the first level, whole; of three at the second, hurt and held by conditions; of five at act II
// (the fourth level, the figures earned: doc/design/character-page.md (archived: docs-prune-2026-12-28)), each member's
// page in turn
// (CharacterCompanies).
//   bun scripts/contact-sheets.ts --walks character --sizes 1280x800,1440x900,390x844
export class SheetCharacter {
  // The page come to rest: every animation on it finished, or let go of (one cancelled had ended the phone's walk here).
  static async still(page: Page): Promise<void> {
    await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))));
  }
  // The same company on the Spectrum: the statbox over the menu's first page, the list of what they carry, a thing.
  static async dressed(run: SheetRun, save: string, caption: string, id: string): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?render=spectrum',
      reduced: run.reduced, deviceScaleFactor: run.size.width === 390 ? 3 : 1 });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `character-${id}-spectrum`, d);
    await cam.step('first', `The character on the Spectrum, ${caption}`, async () => {
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(save)})`);
      await page.waitForSelector('.zx-rows [data-row]', { timeout: 120000 });
      await d.key('c');
    });
    await cam.step('carries', `The character on the Spectrum, ${caption}: what they carry`, async () => {
      await d.key('c'); await d.key('i');
    });
    await cam.step('thing', `The character on the Spectrum, ${caption}: one thing of it`, () => d.key('Enter'));
    await cam.step('read', `The character on the Spectrum, ${caption}: who they are, over their acts and qualities`,
      async () => {
        // Back out of the thing and of what they carry, which leaves the book; and the sheet again.
        await d.key('Escape'); await d.key('Escape'); await d.key('c');
        const read = page.locator('.zx-rows [data-row="read"]');
        for (let i = 0; i < 6 && !await read.count(); i++) {
          await page.locator('.zx-rows [data-row="else"]').click();
          await page.waitForFunction(() => !document.querySelector('.zx-rows .pressed'));
        }
        await read.click();
      });
    await page.close();
  }
  // The frame's menu beside the page (SheetMenu, OR-8545): what they carry, where they carry anything, else the acts
  // and qualities, the longest list there is of them; one of it; and the first page again.
  static async menu(cam: SheetCamera, d: MonoDriver, caption: string): Promise<void> {
    const list = (await d.inspect()).choices.some(c => c.id === 'carries') ? 'carries' : 'read';
    await cam.step(`menu-${list}`, `The character, ${caption}: the list of what they ${list === 'read' ? 'can do'
      : 'carry'}`, () => d.pick(c => c.id === list, list));
    if (list === 'carries') {
      await cam.step('carries', `The inventory, ${caption}: worn and carried`, () =>
        d.page.locator('.inventory .body-plan').scrollIntoViewIfNeeded());
    }
    const gear = list === 'carries' ? await d.page.locator('.gear-choice').first().getAttribute('data-choice') : null;
    await cam.step('menu-thing', `The character, ${caption}: one of it`,
      () => d.click(list === 'carries' ? '.gear-choice >> nth=0' : '.sheet-menu .choice-row >> nth=0'));
    await cam.step('menu-back', `The character, ${caption}: back at the first page`, async () => {
      await d.key('Escape');
      if (gear) {
        await d.page.waitForFunction(id => document.activeElement?.getAttribute('data-choice') === id, gear);
      }
      await d.key('Escape');
    });
  }
  static async training(cam: SheetCamera, d: MonoDriver, caption: string) {
    const first = d.page.locator('.members.roster .act').first();
    if (await first.count()) { await first.click(); await d.settle(); await this.still(d.page); }
    if (await d.page.locator('.sheet-menu [data-choice="spend"]').count()) {
      await cam.step('development', `Development, ${caption}`, () => d.click('.sheet-menu [data-choice="spend"]'));
      await d.key('Escape');
    }
  }
  // Each of the others turned to, by their faces.
  static async turned(cam: SheetCamera, d: MonoDriver, page: Page, caption: string): Promise<void> {
    const faces = page.locator('.members.roster .act');
    for (let i = 1; i < await faces.count(); i++) {
      await cam.step(`member-${i + 1}`, `The character, ${caption}: the ${['', 'second', 'third', 'fourth',
        'fifth'][i]} of them`, async () => {
        await faces.nth(i).click(); await d.settle(); await SheetCharacter.still(page);
      });
    }
  }
  static async gathered(cam: SheetCamera, d: MonoDriver, caption: string, many: boolean) {
    if (!many) { return; }
    await cam.step('together', `The company together, ${caption}`, async () => {
      const door = '.sheet-menu [data-choice="rehearsal"]';
      for (let i = 0; i < 5 && !await d.page.locator(door).count(); i++) { await d.click('.sheet-menu [data-choice="else"]'); }
      await d.click(door); await d.page.waitForSelector('.company-table .together'); await SheetCharacter.still(d.page);
    });
    await cam.step('memories', `The company's remembered opponents, ${caption}`, async () => {
      await d.click('[data-choice="trial:memories"]'); await d.page.waitForSelector('[data-choice^="trial:foe:"]');
    });
    // The fight's own page (DR-482): its threshold, a turn of it by rounds, and its end with its ways on.
    await cam.step('rehearsal', `The company rehearses the dragon in the drover’s account, ${caption}: the threshold`, async () => {
      await d.click('[data-choice="trial:foe:dragon/red_lineage"]');
      await d.page.waitForSelector('.fight .hand-menu > *'); await d.settle();
    });
    await cam.step('rehearsal-turn', `The dragon rehearsed, ${caption}: a turn of it`, () => d.engage('rounds'));
    await cam.step('rehearsal-end', `The dragon rehearsed, ${caption}: its end, and the ways on`, async () => {
      await d.fight(() => d.key('t'), true); await d.page.waitForSelector('[data-choice="trial:company"]');
    });
    await cam.step('rehearsal-over', `Back from the dragon, ${caption}`, async () => {
      await d.click('[data-choice="trial:company"]'); await d.page.waitForSelector('.company-table .together');
    });
  }
  static async walk(run: SheetRun): Promise<void> {
    for (const company of CharacterCompanies.all) {
      const text = await CharacterCompanies.save(company);
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '', reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, `character-${company.id}`, d);
      await cam.step('rests', `At rest, ${company.caption}`, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
        await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
        await d.settle();
      });
      // Their display page, as Your character opens it (HeroPage, DR-377), and the next of them turned to.
      await cam.step('hero', `Shown, ${company.caption}`, async () => {
        await PlacePages.seek(page, '[data-choice="view:company"]', () => d.settle());
        await d.click('[data-choice="view:company"]');
        await page.waitForSelector('.hero-page'); await SheetCharacter.still(page);
      });
      if (company.members.length > 1) {
        await cam.step('hero-next', `Shown, ${company.caption}: the next of them`, async () => {
          await page.locator('.hero-menu button').filter({ hasText: /Turn to / }).click(); await d.settle();
          await SheetCharacter.still(page);
        });
      }
      await cam.step('first', `The character, ${company.caption}`, async () => {
        await d.reconfigure();
        await page.waitForSelector('.character');
        await SheetCharacter.still(page);
      });
      // What they do (section B, slice 2), scrolled to its head: on a phone it follows the body, below the first view.
      await cam.step('does', `The character, ${company.caption}: what they do`, async () => {
        while (!await page.locator('.sheet-menu [data-choice="read"]').count()) {
          await d.click('.sheet-menu [data-choice="else"]');
        }
        await d.click('.sheet-menu [data-choice="read"]');
        await page.evaluate(() => document.querySelector('.character .does')?.scrollIntoView({ block: 'start' }));
        await d.settle();
      });
      // Who they are, under their saves: what is told of them, and every graded word they have (DR-415).
      await cam.step('who', `The character, ${company.caption}: who they are`, async () => {
        await page.evaluate(() => document.querySelector('.character .persona')?.scrollIntoView({ block: 'center' }));
        await d.settle();
      });
      // The rest of the first one's page, scrolled to its foot (the figures, at act II, are there).
      await cam.step('foot', `The character, ${company.caption}: scrolled to the foot of the page`, async () => {
        await page.evaluate(() => document.querySelectorAll('.folio-leaf, .book-page').forEach(e => {
          e.scrollTop = e.scrollHeight;
        }));
        await d.settle();
      });
      await page.evaluate(() => document.querySelectorAll('.folio-leaf, .book-page').forEach(e => { e.scrollTop = 0; }));
      while (await page.locator('.sheet-menu').getAttribute('data-sheet-page')) { await d.key('Escape'); }
      await SheetCharacter.training(cam, d, company.caption);
      await SheetCharacter.menu(cam, d, company.caption);
      await SheetCharacter.dressed(run, text, company.caption, company.id);
      await SheetCharacter.turned(cam, d, page, company.caption);
      await SheetCharacter.gathered(cam, d, company.caption, company.members.length > 1); await page.close();
    }
  }
}
