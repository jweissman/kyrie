/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { CharacterCompanies } from '../test/support/character-companies';
import { FightSave } from '../test/support/fight-save';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { Rail } from '../test/support/rail';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SetOut } from '../test/support/set-out';

// The party's aside (DR-382), in both dresses: a place with the mark alone, and with the aside unfolded over it or
// beside it, for companies of one, three (hurt and held by conditions) and five; beside it, what the page is while it
// is left open (their display page, the character's sheet, the map); a fight at its threshold and engaged with it
// open; and the game's rows before play, as a life is made. The hex at a glance (HexGlance) is waited for wherever it
// is drawn, and seen before the map of the land is had and after.
//   bun scripts/contact-sheets.ts --walks aside --sizes 1280x800,390x844
export class SheetAside {
  static async walk(run: SheetRun): Promise<void> {
    for (const render of ['painted', 'spectrum'] as const) {
      for (const company of CharacterCompanies.all) {
        await SheetAside.on(run, { render, name: company.id, save: await CharacterCompanies.save(company) },
          (cam, page, d) => SheetAside.place(cam, page, d, { said: `${render}, ${company.caption}`,
            all: company.id === 'one' && render === 'painted' }));
      }
      await SheetAside.on(run, { render, name: 'fight', save: await FightSave.text(2, 3) }, SheetAside.fight);
      await SheetAside.on(run, { render, name: 'before' }, SheetAside.before);
    }
  }
  private static async on(run: SheetRun, { render, name, save }: { render: string; name: string; save?: string },
    walked: (cam: SheetCamera, page: Page, d: MonoDriver) => Promise<void>): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, reduced: run.reduced,
      query: `?render=${render}${save ? '' : '&world=a1&origin=wanderer'}` });
    page.setDefaultTimeout(30000);
    await page.waitForFunction(() => 'kyrieMono' in window);
    if (save) { await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(save)})`); }
    await page.waitForSelector(Rail.mark, { timeout: 120000 });
    await d.settle(); await page.waitForTimeout(1500);
    await walked(SheetWalks.camera(run, page, `aside-${render}-${name}`, d), page, d);
    await page.close();
  }
  private static async place(cam: SheetCamera, page: Page, d: MonoDriver,
    { said, all }: { said: string; all: boolean }) {
    await cam.step('mark', `${said}: the mark alone`, () => d.settle());
    await cam.step('open', `${said}: the aside`, async () => { await SheetAside.unfold(page); await d.settle(); });
    await cam.step('foot', `${said}: the aside's foot`, async () => {
      await page.evaluate(() => document.querySelector('.aside-foot')?.scrollIntoView({ block: 'end' }));
      await page.locator('.aside [data-action="options"]').hover();
    });
    if (!all) { return; }
    await SheetAside.beside(cam, page, d, said);
    await cam.step('map-had', `${said}: the aside, the map of the land had`, async () => {
      await Rail.earn(page); await SheetAside.unfold(page); await d.settle();
      await page.evaluate(() => document.querySelector('.aside-hex')?.scrollIntoView({ block: 'end' }));
    });
    await cam.step('hero', `${said}: their page, by their likeness`, async () => {
      await Rail.aside(page, true);
      await page.locator('.aside-lead button.aside-who').click(); await d.settle(); await page.waitForTimeout(700);
    });
  }
  // The aside unfolded, and the hex in it drawn, where it is.
  private static async unfold(page: Page): Promise<void> {
    await Rail.aside(page, true);
    await page.waitForFunction(() => !document.querySelector('.aside-hex:is(.awaited, :has([data-board="loading"]))'));
    await page.waitForTimeout(700);
  }
  // On a wide window, the pages the aside is left open beside.
  private static async beside(cam: SheetCamera, page: Page, d: MonoDriver, said: string) {
    for (const [key, words] of [['c', 'the character\'s sheet'], ['m', 'the map'], ['j', 'the notes']] as const) {
      if (!await page.locator('[data-aside="beside"]').count()) { break; }
      await cam.step(`with-${key}`, `${said}: ${words}, the aside left open`, async () => {
        await Rail.earn(page); await page.keyboard.press(key); await d.settle(); await page.waitForTimeout(700);
      });
      if (await page.locator('.book-page, .field-map').count()) { await page.keyboard.press('Escape'); await d.settle(); }
    }
  }
  private static async fight(this: void, cam: SheetCamera, page: Page, d: MonoDriver) {
    await cam.step('fight', 'A fight, the mark', async () => {
      // A candle lit, and the band attacked where it does not come on at once.
      for (const words of [/light a candle/i, /^\s*Attack/]) {
        const row = page.locator('[data-choice], .zx [data-row]', { hasText: words }).first();
        if (await page.locator('.fight, .zx-fight').count() || !await row.count()) { continue; }
        await row.click(); await d.settle(); await page.waitForTimeout(2000);
      }
      await page.waitForSelector('.fight, .zx-fight', { timeout: 30000 }); await d.settle();
    });
    await cam.step('fight-open', 'A fight, the aside unfolded', async () => {
      await SheetAside.unfold(page);
    });
    await cam.step('fight-engaged', 'A fight engaged, the aside open or put away', async () => {
      if (await page.locator('[data-aside="over"]').count()) { await Rail.aside(page, false); }
      // The Spectrum's fight has no threshold (OR-10899): its hand is there already.
      const engage = page.locator('button', { hasText: /^\s*Engage/ }).first();
      if (await engage.count()) { await engage.click(); }
      await page.waitForTimeout(1500);
    });
  }
  private static async before(this: void, cam: SheetCamera, page: Page, d: MonoDriver) {
    await cam.step('making', 'A life being made, the mark', () => d.settle());
    await cam.step('making-open', 'A life being made, the game\'s rows', async () => {
      await Rail.aside(page, true); await page.waitForTimeout(700);
      await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    });
    await Rail.aside(page, false);
    await cam.step('set-out', 'Set out into a town, the aside unfolded', async () => {
      if (await page.locator('.zx').count()) {
        await page.locator('.zx :is([data-row], .zx-mark)', { hasText: /set out/i }).first().click();
      } else { await SetOut.now(page); }
      await page.waitForSelector('[data-mode="explore"], [data-mode="prologue"], .zx[data-template="scene"]');
      await d.settle(); await SheetAside.unfold(page);
    });
    const talk = page.locator('[data-choice$="#talk"]:visible, .zx [data-row$="#talk"]').first();
    if (await page.locator('[data-aside="beside"]').count() && await talk.count()) {
      await cam.step('talk', 'A conversation beside the aside', async () => {
        await talk.click(); await d.settle(); await page.waitForTimeout(1000);
      });
      await page.keyboard.press('Escape'); await d.settle();
    }
    await SheetAside.beside(cam, page, d, 'a town');
  }
}
