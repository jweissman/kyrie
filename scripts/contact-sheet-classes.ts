/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The title and the class page as the owner asked for them on 2 December (OR-7190, OR-7191, OR-7192), in both
// renderings, painted and the Spectrum: the title at rest and a way in considered; then the making on the reference
// country to the calling, its page as it comes, attention moving across three callings (a row the hand rests on, which
// turns the wheel; an emblem the hand is on, which does not; a row pressed, read), and the calling taken by a hold.
//   bun scripts/contact-sheets.ts --walks classes --sizes 1280x800,390x844
export class SheetClasses {
  static readonly renders = ['painted', 'spectrum'] as const;
  static async walk(run: SheetRun): Promise<void> {
    for (const render of SheetClasses.renders) {
      await SheetClasses.title(run, render);
      await SheetClasses.making(run, render);
    }
  }
  private static async title(run: SheetRun, render: string): Promise<void> {
    const { page } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: `?render=${render}`,
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `classes-${render}`);
    await cam.step('title', `The title (${render})`, () => page.waitForTimeout(3500));
    await cam.step('title-lit', `The title, its way in considered (${render})`, async () => {
      await page.locator('[data-action="begin"], [data-row="begin"]').first().hover();
      await page.waitForTimeout(400);
    });
    await page.close();
  }
  private static async making(run: SheetRun, render: string): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
      query: `?world=s0&render=${render}`, reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, `classes-${render}`, driver);
    if (!await cam.step('first', `Creation: its first page (${render})`, () => page.waitForTimeout(6000))) { return; }
    for (let n = 0; n < 6 && !await SheetClasses.calling(page); n++) {
      await SheetClasses.on(page);
      await cam.shot(`step-${n + 1}`, `Creation: the next step (${render})`);
    }
    if (!await SheetClasses.calling(page)) { cam.broken = true; return; }
    await SheetClasses.attend(cam, page, render);
  }
  // The two school pages need their own views, including the reading beside the chosen course.
  static async schools(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
      query: '?world=s0&render=painted', reduced: run.reduced });
    const cam = SheetWalks.camera(run, page, 'schools', driver);
    try {
      await cam.step('major', 'The mage’s schools', async () => {
        await page.locator('[data-option]').first().waitFor();
        for (let n = 0; n < 6 && !await SheetClasses.calling(page); n++) {
          if (await SheetClasses.row(page, 'hero').isVisible()) {
            await MonoDriver.enter(page, '[data-option="hero"]');
            await page.waitForTimeout(950);
          } else { await SheetClasses.on(page); }
        }
        await SheetClasses.find(page, 'mage');
        await MonoDriver.enter(page, '[data-option="mage"]');
        await SheetClasses.find(page, 'minor_schools');
        await SheetClasses.row(page, 'minor_schools').click();
        await page.waitForTimeout(550);
      });
      await cam.step('minor', 'A first course in light', async () => {
        await MonoDriver.enter(page, '[data-option="minor_schools"]');
        await SheetClasses.find(page, 'illuminationist');
        await SheetClasses.row(page, 'illuminationist').click();
        await page.waitForTimeout(550);
      });
    } finally { await page.close(); }
  }
  private static async find(page: Page, id: string) {
    await page.waitForTimeout(850);
    for (let i = 0; i < 5 && !await SheetClasses.row(page, id).isVisible(); i++) {
      await page.locator('[data-option="more"], [data-action="more"]').first().click({ timeout: 2500 });
      await page.waitForTimeout(450);
    }
  }
  private static calling(page: Page): Promise<boolean> {
    return page.evaluate(() => !!document.querySelector('[data-option="warrior"], [data-row="warrior"]'));
  }
  private static async on(page: Page): Promise<void> {
    const row = '[data-option]:not([data-option="more"]):not(:disabled), [data-row]:not([aria-disabled])';
    const at = page.locator(row).first(), held = await at.getAttribute('data-press') === 'hold';
    await at.focus();
    await page.keyboard.down('Enter'); await page.waitForTimeout(held ? 1000 : 60); await page.keyboard.up('Enter');
    await page.waitForTimeout(900);
  }
  private static row(page: Page, id: string) { return page.locator(`[data-option="${id}"], [data-row="${id}"]`).first(); }
  // Attention across three callings, then the calling taken by a hold on its row.
  // The Spectrum pages its rows three at a time: its three are those of its first page.
  private static async attend(cam: SheetCamera, page: Page, render: string): Promise<void> {
    const [first, second, third] = render === 'painted' ? ['mage', 'monk', 'ranger'] : ['mage', 'thief', 'warrior'];
    await cam.step('calling', `The calling's page as it comes (${render})`, () => page.waitForTimeout(800));
    await cam.step('attend-row', `The hand resting on the ${first}'s row: the wheel turned to it (${render})`, async () => {
      await page.mouse.move(4, 4); await SheetClasses.row(page, first).hover(); await page.waitForTimeout(1400);
    });
    await cam.step('attend-emblem', `The hand on the ${second}'s emblem (its row, where none): its note, the wheel still (${render})`, async () => {
      const emblem = page.locator(`[data-emblem="${second}"]`);
      if (!await emblem.count()) {
        await SheetClasses.row(page, second).hover(); await page.waitForTimeout(400); return;
      }
      const b = (await emblem.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 }); await page.waitForTimeout(500);
    });
    await cam.step('attend-away', `The hand gone from the wheel: the note held (${render})`, async () => {
      await page.mouse.move(4, (page.viewportSize()?.height ?? 800) - 4, { steps: 3 }); await page.waitForTimeout(600);
    });
    await cam.step('read', `The ${third}'s row pressed: read, the wheel turned to it (${render})`, async () => {
      await SheetClasses.row(page, third).click(); await page.waitForTimeout(1400);
    });
    await cam.step('taken', `The ${third} taken by a hold on its row (${render})`, async () => {
      await MonoDriver.enter(page, `[data-option="${third}"], [data-row="${third}"]`); await page.waitForTimeout(1200);
    });
    await page.close();
  }
}
