/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { FightSave } from '../test/support/fight-save';
import { FightFit } from '../test/support/fight-fit';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The fight's layout (OR-4280): fights of stated shapes as the page first draws them, a company of one to four against
// one to six, each shot and measured (FightFit: what runs past the window or is cut by its own box). KYRIE_FIGHTS
// names the shapes as company x foes (the default the owner's of 29 November, two against three, and the largest).
//   bun scripts/contact-sheets.ts --walks fight --sizes 1744x887,1366x650,1536x730,1920x960,1280x800
export class SheetFight {
  static shapes(): [number, number][] {
    return (process.env.KYRIE_FIGHTS ?? '2x3,4x6').split(',').map(s => s.split('x').map(Number) as [number, number]);
  }
  static async press(page: Page, words: RegExp): Promise<void> {
    await page.locator('.zx [data-row]', { hasText: words }).first().click();
  }
  static async walk(run: SheetRun): Promise<void> {
    for (const [company, foes] of SheetFight.shapes()) {
      const text = await FightSave.text(company, foes);
      // KYRIE_FIGHT_RENDER=spectrum: the Spectrum's fight, measured as the page's is.
      const zx = process.env.KYRIE_FIGHT_RENDER === 'spectrum', root = zx ? '.zx-fight' : '.fight';
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
        query: zx ? '?render=spectrum' : '', reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, `${zx ? 'zx' : ''}fight${company}x${foes}`, d);
      await cam.step('fight', `A company of ${company} against ${foes}, as the fight is first drawn`, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
        // The Spectrum's rows are pressed by their words (SheetFight.press); the page's by the driver.
        await page.waitForSelector(zx ? '.zx [data-row]' : '[data-mode="explore"]', { timeout: 120000 });
        await d.settle();
        if (zx) { await SheetFight.press(page, /light a candle/); } else { await d.pick(c => /^light:.*candle/.test(c.id), 'a candle'); }
        // A band that does not come on at once is attacked: the fight begun by the company, its reckoning told.
        const came = await page.waitForSelector(root, { timeout: 3000 }).then(() => true, () => false);
        if (!came) {
          if (zx) { await SheetFight.press(page, /^\s*Attack/); } else {
            await d.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'the attack');
          }
        }
        await page.waitForSelector(zx ? '.zx-fight .zx-rows li' : '.fight .hand-menu > *', { timeout: 30000 });
        await d.settle(); await page.waitForTimeout(800);
        const faults = zx ? await FightFit.faults(page, false, root)
          : [...await FightFit.faults(page), ...await FightFit.scrolled(page)];
        console.log(`FIT ${zx ? 'spectrum ' : ''}${SheetWalks.label(run)} ${company}x${foes}: `
          + (zx ? '' : `gap ${await FightFit.gap(page)}, cards ${(await FightFit.sizes(page)).join(' ')}, `)
          + `${faults.length} faults`
          + faults.map(f => `\n  ${f}`).join(''));
      });
      await page.close();
    }
  }
}
