/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SetOut } from './support/set-out';

// A row's second look on a phone, by a finger (OR-2270; the owner, 28 November: a tap reads, a long press commits):
// every row of play is taken at a press (OR-185), so the way to a row's second look is the small mark the engine says
// it has (Depth.more 'beside'), drawn only while the hand is a finger. A tap on it opens the look under the row, in the
// menu's column, and takes nothing; a second tap on the look, or a tap elsewhere, closes it, taking nothing either
// (closed at the click, so that the rows coming back up under the finger are not taken); a tap on the row takes it.
// Without a finger, no mark: the words' title is the second look.
describe.skipIf(!process.env.KYRIE_BROWSER)('a row\'s second look at a touch', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-look-')); await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('opens at a tap beside a row and takes nothing, closes at a second tap or one elsewhere, and the row is taken at a '
    + 'tap of its own', async () => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, pointer: true, query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await d.settle();
    expect(await page.locator('.row-more:visible').count()).toBe(0);
    // A finger on the page: the keys' labels go, and the marks come.
    await page.touchscreen.tap(200, 20); await page.waitForTimeout(200);
    const marks = page.locator('ol.led .row-more:visible');
    expect(await marks.count()).toBeGreaterThan(0);
    // Whether anything was taken: what the engine's frame says of the game (its last entries, the aims and which is
    // followed, where the company is), never the log's length alone: the frame carries its last five entries, and the
    // first row of a1's first place (Resolve to search…, an aim taken up) writes none (OR-8747).
    const taken = async () => { const s = await d.inspect(); return JSON.stringify([s.log, s.aims, s.place, s.mode]); };
    const before = await taken();
    await marks.first().tap(); await page.waitForTimeout(200);
    const look = page.locator('.second-look');
    expect(await look.count()).toBe(1);
    expect((await look.innerText()).trim().length).toBeGreaterThan(0);
    await look.tap(); await page.waitForTimeout(200);
    expect(await look.count()).toBe(0);
    await marks.first().tap(); await page.waitForTimeout(200);
    expect(await look.count()).toBe(1);
    await page.touchscreen.tap(200, 20); await page.waitForTimeout(200);
    expect(await look.count()).toBe(0);
    expect(await taken()).toBe(before);
    await page.locator('ol.led > li:has(.row-more) > .choice-row').first().tap(); await d.settle();
    expect(await taken()).not.toBe(before);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
});
