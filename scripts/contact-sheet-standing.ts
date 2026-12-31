/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { CharacterCompanies } from '../test/support/character-companies';
import { FightSave } from '../test/support/fight-save';
import { HowStands } from '../test/support/how-stands';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { Rail } from '../test/support/rail';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// How the company stands, in the Spectrum (StandingPage, DR-630), which has no aside: a place at rest, the page by a
// press on the bar, the company's, one's own and Options, for companies of one, three (hurt and held by conditions) and
// five; with every surface earned, the map a row of it; and over a fight.
//   bun scripts/contact-sheets.ts --walks standing --sizes 1280x800,390x844
export class SheetStanding {
  static async walk(run: SheetRun): Promise<void> {
    for (const company of CharacterCompanies.all) {
      await SheetStanding.on(run, company.id, await CharacterCompanies.save(company),
        (cam, page, d) => SheetStanding.place(cam, page, d, company.caption));
    }
    await SheetStanding.on(run, 'fight', await FightSave.text(2, 3), SheetStanding.fight);
  }
  private static async on(run: SheetRun, name: string, save: string,
    walked: (cam: SheetCamera, page: Page, d: MonoDriver) => Promise<void>): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, reduced: run.reduced,
      query: '?render=spectrum' });
    page.setDefaultTimeout(30000);
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(save)})`);
    await page.waitForSelector(HowStands.where, { timeout: 120000 });
    await d.settle(); await page.waitForTimeout(1500);
    await walked(SheetWalks.camera(run, page, `standing-${name}`, d), page, d);
    await page.close();
  }
  private static async place(cam: SheetCamera, page: Page, d: MonoDriver, said: string) {
    await cam.step('rest', `${said}: at rest`, () => d.settle());
    await cam.step('page', `${said}: how they stand`, async () => {
      await HowStands.open(page); await page.waitForTimeout(1200);
    });
    const company = page.locator(HowStands.row('company'));
    if (await company.count()) {
      await cam.step('company', `${said}: the company`, async () => { await company.click(); await page.waitForTimeout(600); });
      await page.click(HowStands.cross);
    }
    await cam.step('earned', `${said}: how they stand, the map and the notes had`, async () => {
      await HowStands.away(page); await Rail.earn(page); await HowStands.open(page); await page.waitForTimeout(1200);
    });
    await cam.step('options', `${said}: Options from it`, async () => {
      await page.click(HowStands.row('options')); await page.waitForTimeout(600);
    });
  }
  private static async fight(this: void, cam: SheetCamera, page: Page, d: MonoDriver) {
    await cam.step('fight', 'A fight', async () => {
      // A candle lit, and the band attacked where it does not come on at once.
      for (const words of [/light a candle/i, /^\s*Attack/]) {
        const row = page.locator('.zx [data-row]', { hasText: words }).first();
        if (await page.locator('.zx-fight').count() || !await row.count()) { continue; }
        await row.click(); await d.settle(); await page.waitForTimeout(2000);
      }
      await page.waitForSelector('.zx-fight'); await d.settle();
    });
    await cam.step('fight-page', 'How they stand, over a fight', async () => {
      await HowStands.open(page); await page.waitForTimeout(800);
    });
  }
}
