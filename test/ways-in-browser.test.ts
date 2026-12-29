/// <reference lib="dom" />
// OR-300 in the browser, at a desk's size and a phone's: a game kept, paused by Options from the party's aside and left
// by Save and quit; the title then offers Continue and New Game, the engine's rows (OR-1072); Continue takes the game
// up where it stood. A kept game this build cannot open is refused when tried, said plainly on the title, and
// remembered after a reload, Continue gone; New Game asks how the new life begins (no map: OR-1271). Opt in with
// KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// The title's menu is its ways in alone (OR-4850): Options and the encyclopedia are its rail's marks, apart from it.
const apart: string[] = [];
const ways = (page: Page) => page.$$eval('.title-menu [data-action]', els => els.map(e => e.getAttribute('data-action')));
describe.skipIf(!process.env.KYRIE_BROWSER)('the ways in, and back to the title from a game', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-ways-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`offers Continue and New Game at ${size.width}×${size.height}, and refuses what it cannot open`,
      async () => {
        const { page, driver, errors } = await MonoBrowser.page(browser, size, { site, pointer: false, query: '' });
        await page.waitForSelector('.title-menu .way-in', { timeout: 120000 });
        expect(await ways(page)).toEqual(['begin', ...apart]);
        const base = page.url().split('?')[0]!;
        await page.goto(`${base}?world=a1&origin=lost&render=painted`);
        await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
        await SetOut.now(page);
        await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
        await driver.settle();
        await page.waitForTimeout(3000);
        const before = (await driver.inspect()).place?.id;
        // Options from the party's aside (DR-382), its last row back to the game and the aside as it was left; and the
        // title from Options too, by Save and quit (OR-11377).
        await Rail.aside(page, true);
        await page.click('.aside [data-action="options"]');
        await page.waitForSelector('[data-mode="options"]', { timeout: 5000 });
        expect(await page.$$eval('.options-page .rows [data-action]', els => els.map(e => e.textContent?.trim()).at(-1)))
          .toBe('Back to the game');
        await page.click('.options-page [data-action="back"]');
        await Rail.aside(page, true);
        await page.click('.aside [data-action="options"]');
        await page.click('.options-page [data-action="quit"]');
        await page.click('[data-action="title"]');
        await page.waitForSelector('[data-action="continue"]', { timeout: 10000 });
        expect(await ways(page)).toEqual(['begin', 'continue', ...apart]);
        await page.click('[data-action="continue"]');
        await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
        await driver.settle();
        expect((await driver.inspect()).place?.id).toBe(before);
        // A kept game this build cannot open: tried, refused, said; and after a reload, said again, Continue gone.
        // Spoilt from the title, where nothing is being kept: spoilt in play, the game taken up had been kept again
        // after it on a slow runner, up to four seconds late, and Continue opened that (nightly 51558645513).
        await page.goto(`${base}?render=painted`);
        await page.waitForSelector('[data-action="continue"]', { timeout: 60000 });
        await page.evaluate(() => {
          const about = JSON.parse(localStorage.getItem('kyrie.mono.v1.summary')!) as { stateSlot: string };
          localStorage.setItem(`kyrie.mono.v1.${about.stateSlot}`, '{"version":2,"world":"gone"}');
        });
        await page.goto(`${base}?render=painted`);
        await page.waitForSelector('[data-action="continue"]', { timeout: 60000 });
        await page.click('[data-action="continue"]');
        await page.waitForSelector('[data-id="refused"]', { timeout: 60000 });
        expect(await ways(page)).toEqual(['begin', ...apart]);
        await page.reload();
        await page.waitForSelector('[data-id="refused"]', { timeout: 60000 });
        expect(await ways(page)).toEqual(['begin', ...apart]);
        const told = await page.locator('[data-id="refused"]').boundingBox();
        expect(told!.x).toBeGreaterThanOrEqual(0);
        expect(told!.x + told!.width).toBeLessThanOrEqual(size.width);
        await page.click('[data-action="begin"]');
        // No map asked (OR-1271): New Game's acts, the saved game replaced as one sets out.
        await page.waitForSelector('[data-mode="begin"] [data-action="build"]', { timeout: 5000 });
        expect(errors).toEqual([]);
      }, 600000);
  }
});
