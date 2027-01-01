import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

interface Hall { play: { walk: { at: readonly [number, number]; goal?: unknown }; done: { met: number } };
  rules: { reach?: number } }

// The plain hall played by the mouse alone, and by the keys alone (OR-14206, DR-703).
describe.skipIf(!process.env.KYRIE_BROWSER)('the plain hall by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const at = async (): Promise<readonly [number, number]> =>
    page.evaluate(() => (window as unknown as { kyrieHall: Hall }).kyrieHall.play.walk.at);
  const met = async (): Promise<number> =>
    page.evaluate(() => (window as unknown as { kyrieHall: Hall }).kyrieHall.play.done.met);
  const opened = async (): Promise<void> => {
    page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/arenas/hall/index.html`);
    await page.waitForFunction(() => 'kyrieHall' in window);
  };
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-hall-'));
    await SiteBuild.arenas(site);
    await SiteBuild.hall(site);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  // Forty points to a square, and whoever walks at the middle.
  test('the secondary button goes to a place, or leads while it is held; bare floor is nothing to the primary',
    async () => {
    await opened();
    await page.mouse.click(560 + 120, 400);
    await page.waitForTimeout(300);
    expect(await at()).toEqual([30, 20]);
    await page.mouse.click(560 + 120, 400, { button: 'right' });
    await page.waitForTimeout(900);
    expect((await at()).map(Math.round)).toEqual([33, 20]);
    await page.mouse.move(560, 700);
    await page.mouse.down({ button: 'right' });
    await page.waitForTimeout(600);
    await page.mouse.move(260, 400);
    await page.waitForTimeout(600);
    await page.mouse.up({ button: 'right' });
    const [x, y] = await at();
    expect(y).toBeGreaterThan(22);
    expect(x).toBeLessThan(32);
    await page.waitForTimeout(300);
    expect(await at()).toEqual([x, y]);
    await page.close();
  }, 30000);
  test('the browser opens no menu there, and the third button starts none of its scrolling', async () => {
    await opened();
    const kept = await page.evaluate(() => {
      const box = document.getElementById('hall')!;
      return ([['contextmenu', 2], ['mousedown', 1], ['auxclick', 1]] as const)
        .map(([name, button]) => box.dispatchEvent(new MouseEvent(name, { button, bubbles: true, cancelable: true })));
    });
    expect(kept).toEqual([false, false, false]);
    await page.close();
  }, 30000);
  test('a bolt goes off by itself, and the straw is struck by the mouse from across the floor, and by the keys',
    async () => {
    await opened();
    await page.waitForFunction(() => (window as unknown as { kyrieHall: Hall }).kyrieHall.play.done.met > 0, null,
      { timeout: 15000 });
    await page.mouse.click(560, 400 - 6 * 40 - 20);
    await page.waitForTimeout(1500);
    expect((await at())[1]).toBeWithin(14.5, 15.5);
    const before = await met();
    await page.keyboard.press('Space');
    await page.waitForTimeout(950);
    expect(await met()).toBeGreaterThan(before);
    await page.keyboard.down('KeyS');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyS');
    expect((await at())[1]).toBeGreaterThan(17);
    await page.close();
  }, 40000);
});
