import { afterAll, beforeAll, describe, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// How one fights and what one has, by hand, the engine in a worker beside it (OR-14432, OR-14435).
describe.skipIf(!process.env.KYRIE_BROWSER)('the build and the pack by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const place = (n: number): Locator => page.locator(`[data-key="place-${n}"]`);
  const kept = (name: string): Locator => page.locator('.build-kept .build-line', { hasText: name });
  const opens = async (): Promise<unknown> => page.goto(`http://localhost:${server.port}/arenas/pack/index.html`);
  const has = async (n: number, words: string): Promise<void> =>
    place(n).filter({ hasText: words }).waitFor({ timeout: 10000 });
  // The engine has answered when the thing is no more among the others.
  const gone = async (name: string): Promise<void> => kept(name).waitFor({ state: 'detached', timeout: 10000 });
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-pack-'));
    await SiteBuild.pack(site);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('a thing is put in a place, and its words change along the lines before it is let go', async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await opens();
    await kept('Burning Hands').click();
    await place(1).click();
    // The next one is taken before the engine has answered, and is not lost from the hand.
    await kept('Fireball').click();
    await place(2).hover();
    await has(2, 'Sets fire to whoever strikes you.');
    await place(3).hover();
    await has(3, 'Bursts from you, and throws them back.');
    await has(2, 'Nothing yet');
    await place(3).click();
    await gone('Fireball');
    await has(1, 'Burning Hands');
    // By the keys it goes along the places that are its own, and what stood there is seen where it would go instead:
    // to where the other was, which has a way for it too.
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await has(1, 'Fireball');
    await has(3, 'Burning Hands');
    await page.keyboard.press('Escape');
    await has(3, 'Fireball');
    await has(1, 'Burning Hands');
    await page.close();
  }, 30000);
  test('it is dragged there as well, and back among the things', async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await opens();
    await kept('Fireball').hover();
    await page.mouse.down();
    await place(2).hover({ force: true });
    await page.mouse.up();
    await gone('Fireball');
    await place(2).hover();
    await page.mouse.down();
    await kept('Web').hover({ force: true });
    await page.mouse.up();
    await kept('Fireball').waitFor({ timeout: 10000 });
    await has(2, 'Nothing yet');
    await page.close();
  }, 30000);
  test('by touch: one press takes it, one shows it in a place, and one puts it there', async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    page = await context.newPage();
    await opens();
    await kept('Fireball').tap();
    await place(2).tap();
    await has(2, 'Sets fire to whoever strikes you.');
    await place(2).tap();
    await gone('Fireball');
    await kept('Ring of Protection').tap();
    await kept('Ring of Protection, worn').waitFor({ timeout: 10000 });
    await context.close();
  }, 30000);
});
