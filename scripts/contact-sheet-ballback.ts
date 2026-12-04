/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { SheetCamera } from './contact-sheet-camera';

// Back returns to the page it came from (the owner's play, 5 December, OR-7620): the title, its hammer (Options), the
// crystal ball, then Back to Options and Back to the title, in both clients; never the game's page, never seen here.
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
      await page.getByText(/crystal ball/i).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
    });
    await cam.step('ball', `${name}: the crystal ball, from Options`, async () => {
      await SheetBallBack.press(page, zx, /crystal ball/i);
      await page.getByText(/copy the report/i).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
    });
    await cam.step('back-options', `${name}: Back, to Options`, async () => {
      await SheetBallBack.press(page, zx, /^\W*Back\W*$/);
      await page.getByText(/letters/i).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
    });
    await cam.step('back-title', `${name}: Back again (Escape), to the title`, async () => {
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    });
  }
}
