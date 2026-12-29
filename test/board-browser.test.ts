/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { SetOut } from './support/set-out';

// The map's board (Mission 18, the owner's addendum), where the browser can draw in three dimensions: the country as
// hex tiles over the whole map, where you are on it, each town and place known a button reached by the keys, and a
// town chosen there planned and set out for as on the flat map. Software GL in a headless browser stands in for a
// GPU. Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('the map\'s board, in three dimensions', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-board-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('draws the country, you on it, and plans and sets out for a town chosen by the keys', async () => {
    // One come in debt, who knows the country's roads as a trader does: since the map draws what the company knows
    // (OR-810), a fresh life knows no town but its own, and the board drew one town.
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, pointer: false, query: '?world=kite&origin=debt' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    const from = (await driver.inspect()).place?.id;
    // Play begins in the town (Mission 20's amendment 1); M raises the map wherever the company is, and keeps it up.
    await driver.mode('m');
    await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 180000 });
    const drawn = await page.evaluate(() => {
      const canvas = document.querySelector('.field-land.board canvas')!.getBoundingClientRect();
      const stage = document.querySelector('.world-page .surface')!.getBoundingClientRect();
      return { whole: canvas.width >= stage.width - 1 && canvas.height >= stage.height - 1,
        you: document.querySelectorAll('.board-labels [aria-current="location"]').length,
        towns: document.querySelectorAll('.board-town').length, signs: document.querySelectorAll('.board-sign').length };
    });
    expect(drawn.whole).toBe(true);
    expect(drawn.you).toBe(1);
    expect(drawn.towns).toBeGreaterThan(1);
    await page.focus('[data-action="map-place"][data-id="region__s4"]');
    await page.keyboard.press('Enter');
    const card = await page.textContent('.enter-card');
    expect(card).toContain('Fieldkeep');
    // How long by the ways the company knows, and when it would come there, set out as facts (see RouteCard).
    expect(card).toMatch(/TimeAbout \d+½? hours?Arrive\d/);
    // Seen is not there: travelled to, come to its gate on the map, then entered (the owner, 5 November).
    expect(await page.locator('.enter-card .map-menu [data-action="enter"]').count()).toBe(0);
    await MonoDriver.press(page, '.enter-card .map-menu [data-action="set-out"]');
    await driver.settle();
    // Come to it, or stopped on the way where the map marks it (kite's bridge over the Redwater): either way the map
    // stays up over where the company is, and it is entered from there.
    await page.waitForSelector('.enter-card[data-state="arrived"], .world-page.interrupted', { timeout: 30000 });
    await page.click('[data-action="put-away-map"]');
    const after = await driver.inspect();
    expect([after.mode, after.place?.id !== from]).toEqual(['explore', true]);
    expect(await page.locator('.world-page.scale-scene').count()).toBe(1);
    // Going anywhere is the map's alone: the notes set out for nowhere (the owner, 4 November; test/map-browser's
    // first case, the same walk, merged here).
    await driver.mode('j');
    expect(await page.locator('.journal [data-action="set-out"]').count()).toBe(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 400000);
});
