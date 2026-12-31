/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { ReaderOptions } from '../web/reader/reader-options';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { Rail } from '../test/support/rail';
import { SheetOpenings } from './contact-sheet-openings';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SheetWayOut } from './contact-sheet-wayout';
import type { SheetCamera } from './contact-sheet-camera';

// What no other walk pictures (DR-639, the old visual rows settled by one set of pictures): the Options from the title,
// the map with a place chosen on it and its route card, nearer and further, the place it is raised over and the
// character's page, and the first page of the oubliette, whose rows are long; in both dresses, at the usual letters and
// at Larger. A trader's life in a1, who knows the country's roads. Of the map it says what a picture cannot: how many
// of its names stand over one another, whether where the company is stands clear of the card, and how far apart two
// places are drawn as it is brought nearer and put further off.
//   bun scripts/contact-sheets.ts --walks map --sizes 1280x800,1024x768,844x390,390x844
export class SheetMap {
  static async walk(run: SheetRun): Promise<void> {
    for (const render of ['painted', 'spectrum'] as const) {
      for (const size of ['usual', 'larger'] as const) { await SheetMap.at(run, render, size); }
    }
  }
  private static async at(run: SheetRun, render: 'painted' | 'spectrum', letters: 'usual' | 'larger'): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, reduced: run.reduced,
      query: `?render=${render}` });
    page.setDefaultTimeout(60000);
    await page.evaluate(([k, v]) => { localStorage.setItem(k!, v!); }, [ReaderOptions.key,
      JSON.stringify({ ...ReaderOptions.usual, render, size: letters })]);
    await page.reload();
    const zx = render === 'spectrum', row = SheetWayOut.row.bind(null, zx), said = `${render}, ${letters} letters`;
    const [options, pit, map] = ['options', 'pit', 'map'].map(walk =>
      SheetWalks.camera(run, page, `${walk}-${render}-${letters}`, d)) as [SheetCamera, SheetCamera, SheetCamera];
    const pages = [['options', 'options'], ['settings', 'options:settings'], ['page', 'options:page']] as const;
    for (const [name, at] of pages) {
      await options.step(name, `${said}: Options, ${name}`, async () => {
        await page.locator(row(at)).first().click(); await page.waitForTimeout(700);
      });
    }
    await pit.step('first', `${said}: the oubliette's first page`, async () => {
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(SheetOpenings.oubliette.begun)})`);
      await MonoBrowser.entered(page, ['explore'], 180000); await d.settle(); await page.waitForTimeout(1500);
    });
    await SheetMap.life(map, page, d, { said, zx });
    await page.close();
  }
  private static async life(cam: SheetCamera, page: Page, d: MonoDriver, { said, zx }: { said: string; zx: boolean }) {
    await cam.step('place', `${said}: the place`, async () => {
      await MonoBrowser.scripted(page, 'a1', 'debt'); await Rail.earn(page); await d.settle();
      await page.waitForTimeout(1500);
    });
    await cam.step('character', `${said}: the character's page`, () => d.key('c'));
    await cam.step('raised', `${said}: the map raised`, async () => {
      for (let i = 0; i < 3 && (await d.inspect()).mode !== 'explore'; i++) { await d.key('Escape'); }
      // A moment for the book to shut: the Spectrum's key had raised no map in some runs and had in others.
      await page.waitForTimeout(700); await d.key(zx ? 'w' : 'm');
      if (!zx) { await SheetMap.ready(page); console.log(`  ${said}`, await page.evaluate(SheetMap.read)); }
    });
    if (zx) { return; }
    const chosen = [['town', 'region__s4', 'a town'], ['wild', 'region__z3_edge', 'a place of the country']] as const;
    for (const [name, id, words] of chosen) {
      await cam.step(name, `${said}: ${words} chosen, its card`, async () => {
        await page.focus(`[data-action="map-place"][data-id="${id}"]`); await page.keyboard.press('Enter');
        await page.waitForSelector(`:is(.route-card, .enter-card)[data-id="${id}"]`); await page.waitForTimeout(2500);
        console.log(`  ${said}, ${name}`, await page.evaluate(SheetMap.read));
      });
    }
    for (const [name, press] of [['nearer', 'map-nearer'], ['further', 'map-further']] as const) {
      await cam.step(name, `${said}: the map, ${name} by four presses`, async () => {
        // The second past where it stood: four back and four on.
        for (let i = 0; i < (name === 'nearer' ? 4 : 8); i++) { await page.click(`[data-action="${press}"]`); }
        await page.waitForTimeout(1200); console.log(`  ${said}, ${name}`, await page.evaluate(SheetMap.read));
      });
    }
  }
  private static async ready(page: Page): Promise<void> {
    await page.waitForSelector('.field-land.board[data-board="ready"] .board-you', { timeout: 180000 });
    await page.waitForTimeout(3000);
  }
  // The company's mark and the card over the map by their edges (left, top, right, bottom), and the card's pictures.
  private static readonly read = () => {
    const [you, card] = ['.board-you', '.route-card, .enter-card, .plan'].map(at => document.querySelector(at)
      ?.getBoundingClientRect());
    return JSON.stringify({ covered: !!you && !!card && you.left < card.right - 2 && card.left < you.right - 2
      && you.top < card.bottom - 2 && card.top < you.bottom - 2,
      edges: [you, card].map(r => r && [r.left, r.top, r.right, r.bottom].map(Math.round)),
      pictures: document.querySelectorAll(':is(.route-card, .enter-card) :is(img, picture, canvas)').length });
  };
}
