import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The page that every beast and people is looked at on, by hand (OR-14320).
describe.skipIf(!process.env.KYRIE_BROWSER)('the beasts and peoples by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const wrong: string[] = [];
  const press = async (name: string | RegExp): Promise<void> => page.getByRole('button', { name }).first().click();
  const says = async (words: string): Promise<void> =>
    page.locator('.beasts-side', { hasText: words }).waitFor({ timeout: 10000 });
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-beasts-'));
    await SiteBuild.arenas(site);
    await SiteBuild.beasts(site);
    browser = await MonoBrowser.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => wrong.push(e.message));
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('it is reached from the arenas, and any one of them is opened, made to go, and left again', async () => {
    await page.goto(`http://localhost:${server.port}/arenas/index.html`);
    // The list of places is behind a key since the hall is the way in (OR-14349).
    await page.locator('.arena-frame').press('l');
    await press('Beasts and peoples');
    await press(/^Wolf/);
    await says('Dire Wolf');
    await press('Dire Wolf');
    await says('triangles');
    for (const does of ['Walk', 'Run', 'Strike', 'Hurt', 'Fall', 'Outline', 'Wires']) { await press(does); }
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(520, 300);
    await page.mouse.up();
    await page.goBack();
    await page.locator('.beasts-sheet').waitFor();
    await press(/^Guard/);
    await press('Another');
    await page.keyboard.press('Escape');
    await page.locator('.beasts-sheet').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForURL(/arenas\/index\.html/);
    expect(wrong).toEqual([]);
  }, 60000);
});
