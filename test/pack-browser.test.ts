import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The pack page by hand, its engine in a worker beside it (OR-14294).
describe.skipIf(!process.env.KYRIE_BROWSER)('the pack by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const thing = (name: string): Locator => page.locator('.pack-tile', { hasText: name });
  const cell = (id: string): Locator => page.locator(`[data-cell="${id}"]`);
  const shows = async (id: string, value: string): Promise<void> =>
    page.locator(`[data-number="${id}"] b`, { hasText: value }).waitFor({ timeout: 10000 });
  const says = async (words: string): Promise<void> =>
    page.locator('.pack-says', { hasText: words }).waitFor({ timeout: 10000 });
  const drags = async (from: Locator, to: Locator): Promise<void> => {
    await from.hover();
    await page.mouse.down();
    await to.hover({ force: true });
  };
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-pack-'));
    await SiteBuild.pack(site);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('a thing is dragged on as soon as the page is drawn, and the next one is not lost from the hand', async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://localhost:${server.port}/arenas/pack/index.html`);
    await drags(thing('Ring of Protection'), cell('ring'));
    await page.mouse.up();
    // The engine answers the first while the second is in the hand.
    await drags(thing('Greater Boots of Speed'), cell('feet'));
    await shows('armour', '9');
    expect(await page.locator('.pack-ghost').count()).toBe(1);
    await page.mouse.up();
    await shows('pace', '112%');
    await drags(cell('feet'), page.locator('.pack-none').first());
    await page.mouse.up();
    await shows('pace', '102%');
    // A charm where it can do nothing is refused in words, and where it can the spell says what it does now.
    const spell = (n: number, says: string): Promise<void> =>
      page.locator('.pack-spell', { has: cell(`spell-${n}`) }).filter({ hasText: says }).waitFor();
    await drags(thing('Burning Hands'), cell('spell-1'));
    await page.mouse.up();
    await spell(1, 'Burning Hands');
    await drags(thing('Long Needle'), cell('socket-1'));
    await page.mouse.up();
    await says('no one shot for the Long Needle');
    await drags(thing('Long Needle'), cell('spell-2'));
    await says('No spell stands there for the Long Needle to change');
    await page.mouse.up();
    // Any part of a spell's card is its socket to a charm; and what is let go beside every place goes back.
    await drags(thing('Long Needle'), page.locator('.pack-load'));
    await says('Let go here, it goes back.');
    await page.mouse.up();
    await says('Long Needle goes back where it was.');
    await drags(thing('Long Needle'), page.locator('.pack-spell b').first());
    await says('Let it go to put it in.');
    await page.mouse.up();
    await spell(0, 'Goes on through to the next behind.');
    await page.close();
  }, 30000);
  test('two touches put a thing on, and two take it off', async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    page = await context.newPage();
    await page.goto(`http://localhost:${server.port}/arenas/pack/index.html`);
    for (const pace of ['107%', '102%']) {
      const boots = pace === '107%' ? thing('Boots of Speed').first() : cell('feet');
      await boots.tap();
      await boots.tap();
      await shows('pace', pace);
    }
    await context.close();
  }, 30000);
});
