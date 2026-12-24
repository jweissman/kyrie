/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetHour } from './contact-sheet-hour';
import { PlacePages } from '../test/support/place-pages';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The core pages, each pictured at its full resolution for a design review (OR-1091, the owner's review of the
// tablet sheet): the title, creation, a place at rest, a conversation, trade and a fight, at a desk's size, an
// upright tablet's and a phone's (bun scripts/contact-sheets.ts --core). The fight is pictured at three moments, for
// a reader asked to tell from one frame who is hurt and how badly, whose turn it is and what they can do (OR-1133):
// the company to act, whom to strike being chosen, and a round on, blows taken on both sides. A wonder is left out
// until a wonder has an instrument of its own (OR-1139).
export class SheetCore {
  static async walk(run: SheetRun): Promise<void> {
    await SheetCore.title(run);
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'core', d), hour = new SheetHour(page, d, cam);
    await cam.step('creation', 'Creation: its first step, a people chosen', () =>
      page.waitForSelector('[data-mode="create"]', { timeout: 120000 }));
    // Where the life begins, played by the engine's question (OR-8082: the walk had gone to Millholm's green, and timed
    // out once a1's life began on the causeway into Lowmouth).
    await cam.step('resting', 'A place at rest: where the life begins', async () => {
      await page.click('[data-action="start"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
    if (await page.locator(PlacePages.more).count()) {
      await cam.step('resting-more', 'The same place, Something else…: the rest on one page, by kind (OR-7989)', async () => {
        await d.click(PlacePages.more);
      });
    }
    await cam.step('character', 'Your character: their likeness and what they are (DR-377)', async () => {
      // Among what is worth doing, or under Yourself… (OR-1495).
      await PlacePages.seek(page, '[data-choice="view:company"]', () => d.settle());
      await d.click('[data-choice="view:company"]');
    });
    await cam.step('sheet', 'Change gear and skills: the backstage, one page (OR-1492)', () => d.reconfigure());
    await page.keyboard.press('Escape'); await d.settle();
    await cam.step('conversation', 'A conversation: someone who keeps a stall', () => hour.trader());
    await cam.step('trade', "Trade: the stall's goods", () => d.click('[data-action="trade"]'));
    await SheetCore.fight(page, d, cam, hour);
    await page.close();
  }
  // The first fight the engine's leads go to, as the hour's walk finds it.
  private static async fight(page: Page, d: MonoDriver, cam: SheetCamera, hour: SheetHour): Promise<void> {
    await cam.step('combat', 'A fight: the company to act', async () => {
      if (await page.locator('[data-action="trade-back"]').count()) { await d.click('[data-action="trade-back"]'); }
      await d.away();
      await hour.toFight();
    });
    await cam.step('combat-aim', 'A fight: Attack pressed, whom to strike being chosen', async () => {
      await d.engage();
      await page.locator('.fight .hand-menu .choice-row').first().click();
      await page.waitForSelector('.fight .fighter.target', { timeout: 10000 });
    });
    await cam.step('combat-round', 'A fight a round on: a foe struck, blows taken, the company to act again', async () => {
      await page.locator('.fight .fighter.target .pick').first().click(); await d.settle();
      await page.waitForFunction(SheetCore.ours, null, { timeout: 30000 });
    });
  }
  // The company's turn, or the fight over.
  private static ours(): boolean {
    const mono = (window as unknown as { kyrieMono: { inspect(): { combat?: { ours: boolean; outcome?: string } } } })
      .kyrieMono;
    const combat = mono.inspect().combat;
    return !!combat && (combat.ours || !!combat.outcome);
  }
  private static async title(run: SheetRun): Promise<void> {
    const { page } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '', reduced: run.reduced });
    const cam = SheetWalks.camera(run, page, 'core');
    await cam.step('title', 'The title, no game kept', () => page.waitForSelector('.beat-ready'));
    await page.close();
  }
}
