/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { FightSave } from '../test/support/fight-save';
import { FightFit } from '../test/support/fight-fit';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';

// The fight's layout (OR-4280): fights of stated shapes as the page first draws them, a company of one to four against
// one to six, each shot and measured (FightFit: what runs past the window or is cut by its own box). KYRIE_FIGHTS
// names the shapes as company x foes (the default the owner's of 29 November, two against three, the largest, and two
// against one).
//   bun scripts/contact-sheets.ts --walks fight --sizes 1744x887,1366x650,1536x730,1920x960,1280x800
export class SheetFight {
  static shapes(): [number, number][] {
    return (process.env.KYRIE_FIGHTS ?? '2x3,4x6,2x1').split(',').map(s => s.split('x').map(Number) as [number, number]);
  }
  static candle(c: { id: string }): boolean { return /^light:.*candle/.test(c.id); }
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
      await cam.step('threshold', `A company of ${company} against ${foes}, at the fight's threshold`, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
        // The Spectrum's rows are pressed by their words (SheetFight.press); the page's by the driver.
        await page.waitForSelector(zx ? '.zx [data-row]' : '[data-mode="explore"]', { timeout: 120000 });
        await d.settle();
        // A candle lit where the company has one (the save's company may carry none: then the attack, below).
        if (zx) { await SheetFight.press(page, /light a candle/i); }
        else if ((await d.offered()).some(SheetFight.candle)) { await d.pick(SheetFight.candle, 'a candle'); }
        // A band that does not come on at once is attacked: the fight begun by the company, its reckoning told.
        const came = await page.waitForSelector(root, { timeout: 3000 }).then(() => true, () => false);
        if (!came) {
          if (zx) { await SheetFight.press(page, /^\s*Attack/); } else {
            await d.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'the attack');
          }
        }
        await page.waitForSelector(zx ? '.zx-fight .zx-rows li' : '.fight .hand-menu > *', { timeout: 30000 });
        await d.settle(); await page.waitForTimeout(800);
      });
      await cam.step('fight', `A company of ${company} against ${foes}, engaged, as the fight is first drawn`, async () => {
        await d.engage(); await page.waitForTimeout(800);
        const faults = zx ? await FightFit.faults(page, false, root)
          : [...await FightFit.faults(page), ...await FightFit.scrolled(page)];
        console.log(`FIT ${zx ? 'spectrum ' : ''}${SheetWalks.label(run)} ${company}x${foes}: `
          + (zx ? '' : `gap ${await FightFit.gap(page)}, cards ${(await FightFit.sizes(page)).join(' ')}, `)
          + `${faults.length} faults`
          + faults.map(f => `\n  ${f}`).join(''));
      });
      if (!zx) { await SheetFight.answer(page, d, cam); }
      // KYRIE_FIGHT_BLOWS=1: the fight fought on by the company's own tactics (T), its first blows told and then its
      // end, the way on under it (OR-8004: on a phone the newest lines and the end had been drawn twice in one view).
      if (process.env.KYRIE_FIGHT_BLOWS && !zx) { await SheetFight.blows(page, d, cam); }
      await page.close();
    }
  }
  // The turn a heavy blow is gathered against, what answers it among the hand's rows with its stake (HeavyBlow,
  // OR-3304): come to by the company's own tactics, a turn at a time.
  static async answer(page: Page, d: MonoDriver, cam: SheetCamera): Promise<void> {
    await cam.step('answer', 'A heavy blow gathered, and what answers it among the rows', async () => {
      const risen = page.locator('.fight .hand-menu > *', { hasText: /turns its .* aside/ });
      for (let i = 0; i < 24 && !await risen.count(); i++) { await d.key('t'); await page.waitForTimeout(300); }
      await risen.first().waitFor({ timeout: 1000 }); await page.waitForTimeout(600);
      const faults = await FightFit.faults(page, false);
      console.log(`FIT answer: ${faults.length} faults${faults.map(f => `\n  ${f}`).join('')}`);
    });
  }
  // The blows and the end, each shot, and every told line standing in the window more than once said (OR-8004).
  static async blows(page: Page, d: MonoDriver, cam: SheetCamera): Promise<void> {
    for (const n of [1, 2]) {
      await cam.step(`blow${n}`, `The company's turn ${n === 1 ? 'taken' : 'taken again'}, by its tactics`, async () => {
        await d.key('t'); await page.waitForTimeout(600);
        console.log(`TWICE blow${n}: ${(await SheetFight.twice(page)).join(' | ') || 'none'}`);
        // Measured as the first is (FightFit), with the newest lines told: on a phone a long exchange (the banshees'
        // first round, five lines) had filled the turn's region under the telling's heading, the heading over them.
        const faults = await FightFit.faults(page, false);
        console.log(`FIT blow${n}: ${faults.length} faults${faults.map(f => `\n  ${f}`).join('')}`);
      });
    }
    await cam.step('end', 'The fight fought to its end, the way on under it', async () => {
      for (let i = 0; i < 60 && !await page.locator('.fight .aftermath, .fight-told').count(); i++) {
        if (!await page.locator('.fight').count()) { break; }
        await d.key('t');
      }
      await page.waitForTimeout(600);
      console.log(`TWICE end: ${(await SheetFight.twice(page)).join(' | ') || 'none'}`);
    });
  }
  // The told lines drawn in the window more than once at the same time (the same words in two rounds count too).
  static async twice(page: Page): Promise<string[]> {
    return await page.evaluate(() => {
      const seen = new Map<string, number>();
      for (const el of document.querySelectorAll<HTMLElement>(':is(.beat, .fresh, .fight-told) p')) {
        const r = el.getBoundingClientRect(), text = el.innerText.trim();
        if (!text || !r.height || r.bottom <= 0 || r.top >= innerHeight || getComputedStyle(el).visibility === 'hidden') { continue; }
        let box: HTMLElement | null = el.parentElement, hidden = false;
        for (; box; box = box.parentElement) {
          const b = box.getBoundingClientRect(), o = getComputedStyle(box);
          if (o.display === 'none') { hidden = true; break; }
          if (o.overflowY !== 'visible' && (r.bottom <= b.top || r.top >= b.bottom)) { hidden = true; break; }
        }
        if (!hidden) { seen.set(text, (seen.get(text) ?? 0) + 1); }
      }
      return [...seen].filter(([, n]) => n > 1).map(([t, n]) => `${n}x ${t.slice(0, 70)}`);
    });
  }
}
