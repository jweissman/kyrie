/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { Rail } from '../test/support/rail';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { SheetCamera } from './contact-sheet-camera';

// Back returns to the page it came from (the owner's play, 5 December, OR-7620): the title, its hammer (Options), a
// part of it and Back to the title; New Game, Options from the aside, the crystal ball in it (OR-11377), and Back to
// Options and New Game, painted; never a page not seen here.
//   bun scripts/contact-sheets.ts --walks ballback --sizes 1280x800,390x844
export class SheetBallBack {
  static async walk(run: SheetRun): Promise<void> {
    for (const render of ['painted', 'spectrum'] as const) {
      const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
        query: `?render=${render}`, reduced: run.reduced });
      page.setDefaultTimeout(60000);
      await SheetBallBack.steps(SheetWalks.camera(run, page, `ballback-${render}`, driver), page, render === 'spectrum');
      await page.close();
    }
  }
  private static async press(page: Page, zx: boolean, label: RegExp) {
    await page.locator(zx ? '.zx [data-row], .zx button' : 'button, a', { hasText: label }).first().click();
    await page.waitForTimeout(500);
  }
  private static async steps(cam: SheetCamera, page: Page, zx: boolean): Promise<void> {
    const name = zx ? 'spectrum' : 'painted';
    await cam.step('title', `${name}: the title`, () => page.waitForSelector(zx ? '.zx [data-row="begin"]'
      : '[data-action="begin"]', { timeout: 120000 }));
    await cam.step('options', `${name}: the hammer, Options`, async () => {
      await page.locator(zx ? '.zx [data-mark="options"], .zx button[aria-label^="Options"]'
        : '[data-control="title-mark"][data-action="options"]').first().click();
      await page.getByText(/settings/i).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
    });
    await cam.step('options-page', `${name}: Options, its page`, async () => {
      await SheetBallBack.press(page, zx, /^\W*Settings/); await SheetBallBack.press(page, zx, /^\W*Page/);
      await page.waitForTimeout(800);
    });
    await cam.step('back-title', `${name}: Back (Escape), to the settings, Options, and the title`, async () => {
      for (let i = 0; i < 2; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    });
    // Before play the Spectrum has Options on its title alone (DR-630).
    if (zx) { return; }
    await cam.step('ball', `${name}: the crystal ball, in Options, over New Game`, async () => {
      await page.locator(zx ? '.zx [data-row="begin"]' : '[data-action="begin"]').first().click();
      await Rail.aside(page, true);
      await page.locator('.aside [data-action="options"], .aside [data-row="options"]').first().click();
      await page.locator('[data-action="ball"], .zx [data-row="ball"]').first().click();
      await page.getByText(/copy the report/i).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
    });
    await cam.step('back-begin', `${name}: Back, to Options, and to New Game, which it was opened over`, async () => {
      for (let i = 0; i < 2; i++) { await SheetBallBack.press(page, zx, /^\W*Back\W*$/); }
      await page.waitForTimeout(500);
    });
  }
}
