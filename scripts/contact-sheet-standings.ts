/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoDriver } from '../test/support/mono-driver';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { SheetCamera } from './contact-sheet-camera';

// The standings as the owner asked for them on 29 November, evening
// (doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)): the
// making on the reference country, its standing's page with each of the four read at a press, and then each standing
// set out once, its first screen pictured: the commoner's dagger and no coin, the hero's start as it is today, the
// aristocrat's purse and known name, the prince's.
//   bun scripts/contact-sheets.ts --walks standings --sizes 1280x800,390x844
export class SheetStandings {
  static readonly four = ['commoner', 'hero', 'aristocrat', 'prince'];
  static async walk(run: SheetRun): Promise<void> {
    for (const [i, id] of SheetStandings.four.entries()) {
      const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=s0',
        reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, 'standings', driver);
      if (await cam.step(`${id}-first`, `Creation on the reference country, to be ${id}`, () =>
        page.waitForSelector('[data-mode="create"]', { timeout: 120000 }))) {
        await SheetStandings.making(cam, page, id, i === 0);
        // The character's page, its purse as the wealth chart set it (OR-7451): a prince's not counted.
        await cam.step(`${id}-character`, `The ${id}'s character page, its purse`, () => driver.mode('c'));
      }
      await page.close();
    }
  }
  // Through the making, the standing taken as asked and every other step's first card; the standing's page pictured
  // once, each card read at a press; then set out, and the first screen.
  private static async making(cam: SheetCamera, page: Page, id: string, read: boolean): Promise<void> {
    const seen = new Set<string>();
    for (let presses = 0; presses < 14 && !cam.broken; presses++) {
      const where = await page.getAttribute('.creation', 'data-page') ?? 'go';
      if (where === 'go' || seen.has(where)) { break; }
      seen.add(where);
      if (where === 'standing' && read) {
        await cam.shot('standing', 'Creation: the standing, a phase of its own');
        for (const other of SheetStandings.four) {
          await page.click(`[data-option="${other}"]`);
          await cam.shot(`standing-${other}`, `Creation: the ${other} read at a press`);
        }
      }
      // The black cards' step pictured once (Aphrodite and Winter beside the three: five and none, 29 November).
      if (where === 'card' && read) { await cam.shot('card', 'Creation: the black cards, five and none'); }
      // The one asked read last, so that it is the card considered when it is held (a phone takes the considered one).
      if (where === 'standing') { await page.click(`[data-option="${id}"]`); }
      const pick = where === 'standing' ? `[data-option="${id}"]`
        : '[data-option]:not([data-option="more"]):not(:disabled) >> nth=0';
      await MonoDriver.enter(page, pick);
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
        { timeout: 8000 }).catch(() => { cam.broken = true; });
    }
    await cam.step(`${id}-ready`, `Creation: the ${id}'s life made, ready to set out`, () =>
      page.waitForSelector('[data-option="set-out"]'));
    await cam.step(`${id}-opening`, `The ${id}'s first screen`, async () => {
      await MonoDriver.enter(page, '[data-option="set-out"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
  }
}
