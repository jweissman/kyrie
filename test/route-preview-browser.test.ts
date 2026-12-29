/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SetOut } from './support/set-out';

// The way a journey would go is laid on the map before it is set out on (OPR-03: "the route preview no longer shows
// before setting out", counted fixed as not reproduced headlessly, and never checked in the page). The map raised from
// the stage (M) had been given no plan: it laid its own shortest way over the land known, and nothing where any of it
// lay under the mist. In a1 a debtor in Riverview chooses Valerun, two and a half hours by the road, most of it unseen:
// the way is laid over every hex of it, from Riverview to the town.
describe.skipIf(!process.env.KYRIE_BROWSER)('a place chosen on the map', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-route-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  // Its card's "Around Riverview, 13 places" is the way back to where the company stands, among them: it had only shut
  // the map, a list promised and none shown (the second blind playtest, BL-05: "Around Harewater, 25 places"). It
  // opens the place's ways (Go…). One life for both (a world begun is most of a case's cost; they had begun two).
  it('is laid on the map before setting out, over the mist too, and is put away from its own menu, back to the place', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 1440, height: 900 },
      { site, pointer: false, query: '?world=a1&origin=debt' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    // The map is earned (OR-1245): the spec stands on the earned stage.
    await driver.mode('m');
    await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 120000 });
    await page.focus('[data-action="map-place"][data-id="region__s4"]');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => Number(document.querySelector('.field-land.board')?.getAttribute('data-way')) > 0,
      null, { timeout: 10000 }).catch(() => undefined);
    const laid = Number(await page.getAttribute('.field-land.board', 'data-way'));
    expect(await page.textContent('.enter-card, .plan, .route-card')).toContain('Valerun');
    // Riverview's hex, the road's three, Valerun's (JourneyCourse.planned: 42, 43, 44, 45, 46).
    expect(laid).toBe(5);
    await page.focus('[data-action="map-place"][data-id="region__z3_edge"]');
    await page.keyboard.press('Enter');
    // The map's own menu: the chosen place's travel, the nearest roads, and Put away the map, last.
    await page.waitForSelector('.map-menu [data-action="put-away-map"]');
    const rows = await page.locator('.map-menu [data-action]').evaluateAll(es => es.map(e => e.getAttribute('data-action')));
    expect(rows.length).toBeLessThanOrEqual(4);
    expect(rows.at(-1)).toBe('put-away-map');
    await page.click('.map-menu [data-action="put-away-map"]');
    await driver.settle();
    expect(await page.evaluate(() => !!document.querySelector('.world-page.scale-board'))).toBe(false);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
