/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// No words cut to a stub on a phone (the owner, 26 November). A row's aside is said whole or not at all (RowAside):
// beside the drove's aim on Porthalen's green at 390 wide, "take it up as your aim" had been cut to "t.". And a map
// card taller than the room above the dock says it goes on (its foot faded, data-more), where it had been cut at the
// screen's foot with nothing to say so; and the map's zoom control keeps clear of its title. Opt in with
// KYRIE_BROWSER=1.
class Cut {
  // Every aside drawn: its words, and whether it shows them whole (or is dropped, showing none of them).
  static asides(page: Page) {
    return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.row-aside')]
      .filter(e => e.offsetParent !== null).map(e => ({ words: e.textContent ?? '', whole: e.scrollWidth <= e.clientWidth })));
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('a row\'s aside at 390', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-aside-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('is whole or not there, on the green and on the map; a long map card says it goes on; no control over the title',
    async () => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, pointer: true, query: '?world=iscoed' });
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed: 'iscoed', origin: 'drove',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }], opening: 'none' })})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready);
    const green = await Cut.asides(page);
    expect(green.filter(a => !a.whole)).toEqual([]);
    await d.mode('m');
    await page.waitForSelector('[data-action="map-view"]', { timeout: 20000 });
    // Nor does the map's zoom control stand over its title (nothing floats over text): the frame keeps the control's
    // column beside the title's box, so that no name, however long, runs under it.
    expect(await page.evaluate(() => {
      const tools = document.querySelector('.field-tools')?.getBoundingClientRect();
      const title = document.querySelector('.world-bar .title-block')?.getBoundingClientRect();
      return !!tools && !!title && title.right <= tools.left + 0.5;
    })).toBe(true);
    await page.click('[data-action="map-view"] >> nth=0');
    await page.waitForSelector('.route-card [data-action="set-out"]');
    expect((await Cut.asides(page)).filter(a => !a.whole)).toEqual([]);
    const card = await page.locator('.route-card > .rc-told').evaluate(e => ({ more: e.scrollHeight > e.clientHeight + 4,
      said: e.hasAttribute('data-more') }));
    expect(card).toEqual({ more: true, said: true });
    // And its rows stand under what it tells, each whole and none of them scrolled to: Travel there had been under the
    // card's foot (OR-13767).
    const rows = await page.locator('.route-card .map-menu .choice-row').evaluateAll(es => {
      const told = document.querySelector('.route-card > .rc-told')!.getBoundingClientRect();
      const box = document.querySelector('.world-body > .focus')!.getBoundingClientRect();
      return es.map(e => e.getBoundingClientRect()).map(r => r.top >= told.bottom - 1 && r.bottom <= box.bottom + 1);
    });
    expect([rows.length > 1, rows.every(Boolean)]).toEqual([true, true]);
    // On a tablet held upright no mark stands over the three that draw the land nearer (OR-14063).
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect(), tools = [...document.querySelectorAll('.field-tools button')];
      const others = [...document.querySelectorAll('button')].filter(b => !tools.includes(b) && b.checkVisibility()).map(box);
      return [tools.length, tools.map(box).filter(t => others.some(o =>
        o.left < t.right && o.right > t.left && o.top < t.bottom && o.bottom > t.top)).length];
    })).toEqual([3, 0]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
