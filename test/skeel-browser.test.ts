/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { PlacePages } from './support/place-pages';
import { Rail } from './support/rail';

// Fair Weather as a player meets it in the browser, at a desk: the coast road, the town, the tide-board, and the dog on
// the Strand. Keeps screenshots in doc/adventures/fair-weather/playtest when SKEEL_SHOTS is set. Opt in with
// KYRIE_BROWSER=1.
const shots = process.env.SKEEL_SHOTS ? 'doc/adventures/fair-weather/playtest' : '';
const act = async (d: MonoDriver, ...labels: string[]) => {
  for (const label of labels) {
    for (const part of label.split(' › ')) {
      const re = new RegExp(part, 'i');
      await d.pick(c => re.test(c.label), part);
    }
  }
};
const text = (page: Page) => page.evaluate(() => document.body.innerText);
// What a place shows and what is a touch away: the glance, each page of its one menu turned on where it has any, and
// with every lens out (no More… at rest: doc/design/menu-items.md rule 4) each lens looked through (OR-1490). (Look
// about, L, had told the place whole past the scene's three sentences, OR-71; it is gone with the one menu, OR-1492,
// and what it told is read nowhere now: OR-2820.)
const whole = async (page: Page, d: MonoDriver) => {
  const seen = [await text(page)];
  for (let turns = 0; turns < 6 && await page.locator(PlacePages.more).count(); turns++) {
    await page.locator(PlacePages.more).click(); await d.settle();
    const now = await text(page);
    if (now === seen[0]) { break; }
    seen.push(now);
  }
  for (const lens of PlacePages.lenses) {
    const mark = `.rail-mark.opens-${lens}`;
    if (!await page.locator(mark).count()) { continue; }
    await Rail.open(page, lens).catch(() => undefined); await d.settle();
    seen.push(await text(page));
    await Rail.click(page, mark).catch(() => undefined); await d.settle();
  }
  return seen.join('\n');
};

describe.skipIf(!process.env.KYRIE_BROWSER)('Fair Weather in the browser', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-skeel-'));
    await SiteBuild.site(site);
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('comes down the coast road into Skeel, reads the tide-board, and meets the dog on the Strand', async () => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width: 1440, height: 900 },
      { site, query: '?campaign=skeel' });
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    expect(await text(page)).toMatch(/nine miles of shining water/);
    if (shots) { await page.screenshot({ path: `${shots}/browser-1-coast-road.png` }); }
    await act(d, '^To Fore Street');
    expect(await whole(page, d)).toMatch(/built of ships/);
    if (shots) { await page.screenshot({ path: `${shots}/browser-2-fore-street.png` }); }
    await act(d, '^To the quay');
    expect(await whole(page, d)).toMatch(/THE SEA TAKES THE FIFTH/);
    if (shots) { await page.screenshot({ path: `${shots}/browser-3-quay.png` }); }
    // Waited out at the Slip until the water is off the sands (the page offers a walk over them: the dog quarters the
    // sands at low water), at most twelve times: six fixed waits had held only for one draw of the world.
    await act(d, '^To the Slip');
    const low = async () => (await d.inspect()).choices.some(c => /over the sands/i.test(c.label));
    for (let w = 0; w < 12 && !await low(); w++) { await act(d, '^Wait a while'); }
    expect(await low()).toBe(true);
    await act(d, '^To the open Strand');
    // Come out of the town onto the open sand, the page may lead with the map: the place is a touch back.
    const back = page.locator('[data-action="back-to-place"]');
    if (await back.count()) { await back.first().click(); await page.waitForTimeout(300); }
    expect(await whole(page, d)).toMatch(/black dog|curly dog/);
    if (shots) { await page.screenshot({ path: `${shots}/browser-4-strand.png` }); }
    expect(errors).toEqual([]);
  }, 300000);
});
