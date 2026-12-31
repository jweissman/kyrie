/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { HowStands } from '../test/support/how-stands';
import { Rail } from '../test/support/rail';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { SheetCamera } from './contact-sheet-camera';

// The way out of play (OR-4480) and the Spectrum's embers (OR-4490), in both clients: the title (the Spectrum's
// embers), a life set out on at once, its place, the party's aside (the Spectrum: how the company stands) by Escape,
// Options at its Larger letters and the place again with the mark at them, a conversation where there is one, and A new
// life held, to how it begins (the Spectrum's embers again) and the new life's first place, the page never loaded
// again.
//   bun scripts/contact-sheets.ts --walks wayout --sizes 1366x650,390x844
export class SheetWayOut {
  static async walk(run: SheetRun): Promise<void> {
    for (const render of ['painted', 'spectrum'] as const) {
      const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
        deviceScaleFactor: render === 'spectrum' && run.size.width === 390 ? 3 : 1,
        query: `?render=${render}`, reduced: run.reduced });
      page.setDefaultTimeout(60000);
      await SheetWayOut.steps(SheetWalks.camera(run, page, `wayout-${render}`, driver), page, render === 'spectrum');
      await page.close();
    }
  }
  static row(zx: boolean, id: string): string { return `${zx ? `.zx [data-row="${id}"], ` : ''}[data-action="${id}"]`; }
  static async played(page: Page) {
    await page.waitForFunction(() => ['explore', 'prologue'].includes((window as unknown as {
      kyrieMono: { inspect: () => { mode: string } } }).kyrieMono.inspect().mode), undefined, { timeout: 120000 });
  }
  // Check the actual menu column in its loaded face. A character budget alone cannot
  // detect a grid gap left over from an absent price or a clipped button (OR-10330).
  private static async measure(page: Page): Promise<void> {
    const line = await page.locator('.zx [data-row="begin"] .zx-words').evaluate(async words => {
      await document.fonts.ready;
      const sample = document.createElement('span');
      sample.style.cssText = 'display:block;visibility:hidden';
      sample.textContent = 'Attack the conger in the gate-well';
      words.append(sample);
      const range = document.createRange();
      range.selectNodeContents(sample);
      const rects = [...range.getClientRects()], width = sample.getBoundingClientRect().width;
      sample.remove();
      return { width, lines: rects.length, advances: rects.map(r => r.width),
        inside: rects.every(r => r.left >= 0 && r.right <= innerWidth) };
    });
    console.log('Spectrum menu at 390', line);
    if (line.lines !== 1 || !line.inside) { throw new Error('A 34-character title does not fit'); }
  }
  private static async steps(cam: SheetCamera, page: Page, zx: boolean): Promise<void> {
    const row = SheetWayOut.row.bind(null, zx), name = zx ? 'spectrum' : 'painted';
    await cam.step('title', `${name}: the title`, () => page.waitForSelector(row('begin'), { timeout: 120000 }));
    if (zx && page.viewportSize()?.width === 390 && !cam.broken) { await this.measure(page); }
    await cam.step('begin', `${name}: New Game`, async () => {
      await page.click(row('begin')); await page.waitForTimeout(900);
    });
    await cam.step('place', `${name}: a life at once, its place, the aside's mark`, async () => {
      await page.click(row('set-out-now')); await SheetWayOut.played(page);
      await page.keyboard.press('Escape'); await page.waitForTimeout(600);
      if (await page.locator(row('options')).count()) { await page.keyboard.press('Escape'); }
      await page.waitForTimeout(1500);
    });
    // The Spectrum's page of how the company stands (DR-630), where the painted page has its aside.
    await cam.step('aside', `${name}: ${zx ? 'how the company stands' : 'the party\'s aside'}, by Escape`, async () => {
      await page.keyboard.press('Escape'); await page.waitForSelector(row('options'));
    });
    await cam.step('options', `${name}: Options, from the aside, Larger`, async () => {
      for (const at of ['options', 'options:settings', 'options:page']) { await page.click(row(at)); }
      await page.click(zx ? '.zx [data-row="option:size:larger"]' : '[data-key="size"][data-id="larger"]');
      await page.waitForTimeout(900);
    });
    await cam.step('place-larger', `${name}: the place at Larger, the aside's mark`, async () => {
      for (const at of ['options:page', 'options:settings']) {
        await page.keyboard.press('Escape'); await page.waitForSelector(row(at));
      }
      await page.keyboard.press('Escape');
      if (zx) { await HowStands.up(page, true); await HowStands.away(page); } else { await Rail.aside(page, false); }
      await page.waitForTimeout(800);
    });
    // Someone to talk with, where the new life's first place has one.
    const talk = page.locator(zx ? '.zx [data-row]' : '[data-choice]', { hasText: /^(talk to|speak with) /i }).first();
    if (await talk.count()) {
      await cam.step('talk', `${name}: a conversation, the aside's mark`, async () => {
        await talk.click(); await page.waitForTimeout(1500);
      });
    }
    await cam.step('anew', `${name}: A new life, held: how it begins, asked once`, async () => {
      if (zx) { await HowStands.open(page); await page.click(row('options')); } else { await Rail.aside(page, true); }
      await page.locator(row('anew')).first().hover();
      await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up();
      await page.waitForSelector(row('set-out-now'));
    });
    await cam.step('new-life', `${name}: the new life, no reload`, async () => {
      await page.click(row('set-out-now')); await SheetWayOut.played(page); await page.waitForTimeout(1500);
    });
  }
}
