import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Locator } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// What a level offers, on the page (DR-773, OR-14442): the films themselves are test/hall-films.test.ts's.
describe.skipIf(!process.env.KYRIE_BROWSER)('the films of a level on the page', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-films-'));
    await SiteBuild.hall(site);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('every choice of a level has a picture of its own, and no two of it a second apart are the same', async () => {
    const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/arenas/hall/index.html?key=one`);
    await page.locator('.hall-words:not([hidden])').waitFor({ state: 'attached' });
    const offered = async (): Promise<boolean> => page.evaluate(() =>
      !!(window as unknown as { kyrieHall: { play: { offers?: object } } }).kyrieHall.play.offers);
    for (let n = 0; n < 100 && !await offered(); n++) {
      await page.keyboard.down('dsaw'[n % 4]!);
      await page.waitForTimeout(400);
      await page.keyboard.up('dsaw'[n % 4]!);
    }
    const cards = await page.locator('.hall-card').count();
    expect(cards).toBeGreaterThan(1);
    await page.waitForFunction(all => document.querySelectorAll('.hall-card .hall-reel canvas').length === all, cards);
    await page.waitForTimeout(3000);
    const pictures = async (): Promise<string[]> => page.evaluate(() =>
      [...document.querySelectorAll<HTMLCanvasElement>('.hall-card .hall-reel canvas')].map(c => c.toDataURL()));
    const was = await pictures();
    await page.waitForTimeout(1000);
    const is = await pictures();
    expect(was.map((one, n) => one !== is[n])).toEqual(was.map(() => true));
    expect(new Set(is).size).toBe(cards);
    await page.close();
  }, 90000);
  test('a thing is seen at work once it is pointed at, where it stands, and over each place that it is held over', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(`http://localhost:${server.port}/arenas/hall/index.html?key=one`);
    await page.waitForFunction(() => (window as unknown as { kyrieHall?: { begun: boolean } }).kyrieHall?.begun);
    await page.evaluate(() => {
      const { play } = (window as unknown as { kyrieHall: { play: { opens(key: string, from: object): void;
        walk: { at: number[] } } } }).kyrieHall;
      play.opens('one', { tick: 600, at: [...play.walk.at], level: 2, got: 0, spells: [], found: ['oil_flask'],
        places: { oil_flask: 'area' }, foes: [], gold: [], things: [], whole: true });
    });
    await page.waitForFunction(() => !!(window as unknown as { kyrieHall: { play: { rules: { you?: object } } } })
      .kyrieHall.play.rules.you);
    await page.keyboard.press('i');
    const film = (n: number): Locator =>
      page.locator(`[data-key="place-${n}"] .hall-reel canvas`);
    const all = page.locator('.hall-things .hall-reel');
    const at = (n: number): Locator => page.locator(`[data-key="place-${n}"]`);
    await at(1).waitFor();
    await page.waitForTimeout(500);
    // Nothing is made before the hand has pointed at anything.
    expect(await all.count()).toBe(0);
    await at(1).hover();
    await film(1).waitFor();
    await page.waitForTimeout(1500);
    const picture = async (n: number): Promise<string> => film(n).evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const was = await picture(1);
    await page.waitForTimeout(700);
    expect(await picture(1)).not.toBe(was);
    // A spell as well as a tool; and what is only worn has none.
    await at(0).hover();
    await film(0).waitFor();
    await page.locator('.build-kept .build-line', { hasText: 'Staff' }).hover();
    expect(await all.count()).toBe(0);
    await at(1).click();
    await at(0).hover();
    await film(0).waitFor();
    await at(3).hover();
    await film(3).waitFor();
    expect(await all.count()).toBe(1);
    await page.keyboard.press('Escape');
    await page.keyboard.press('i');
    await page.waitForFunction(() =>
      !(window as unknown as { kyrieHall: { reels: { on: boolean } } }).kyrieHall.reels.on);
    await page.close();
  }, 60000);
});
