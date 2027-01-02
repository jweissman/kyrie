import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
});
