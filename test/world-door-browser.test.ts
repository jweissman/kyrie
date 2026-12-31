/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// A world of its own chosen at the door (OR-8611, the owner, 15 December: Tethys "took me to a 'party selection' page
// (which doesn't make sense, the party selection flow should have been disabled a long time ago?) but I couldn't click
// anything and the page seemed hung"): it sets out with the company its author made, on its first place, and no roster
// to form a party from is drawn on the way. Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('a world chosen at the door', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-world-door-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  // The place named in the heading, read as it is written: the heading is drawn in capitals, and since the painting has
  // the whole screen (DR-630) the name stands there alone, where a bar over it had said it in small letters. In a talk,
  // as the kept game is taken up, it stands after who is talked with.
  const halcyon = () => /Halcyon[’']s docking ring/.test(document.querySelector('.zx-title')?.textContent ?? '');
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`opens Tethys on its first place, with no roster on the way, at ${size.width} by ${size.height}`, async () => {
      const page = await browser.newPage({ viewport: size });
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`file://${join(site, 'index.html')}`);
      await page.locator('.world[href*="tethys"]').click();
      let roster = false;
      const watching = setInterval(() => {
        void page.getByText('Ready companies').count().then(n => { roster ||= n > 0; }, () => undefined);
      }, 100);
      // As the door opens it, in the console's own dress (the Spectrum): its first place named at the head.
      await page.waitForFunction(halcyon, undefined, { timeout: 60000 });
      clearInterval(watching);
      expect(roster).toBe(false);
      expect(errors).toEqual([]);
      await page.close();
    }, 120000);
  }
  // Its first page painted, every lens out: four rows, the last of them the turn to the rest, which had been drawn in
  // the Spectrum alone, the act that gave it its place had by no row of the page (OR-13763).
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`turns to the rest of its first place by a row of the painted page, at ${size.width} by ${size.height}`, async () => {
      const { page, driver, errors } = await MonoBrowser.page(browser, size, { site, query: '?campaign=tethys&render=painted' });
      const rows = page.locator('.world-page .choice-row');
      await rows.first().waitFor({ timeout: 100000 }); await driver.settle();
      const labels = () => rows.evaluateAll(all => all.map(e => e.querySelector('.row-label')?.textContent?.trim() ?? ''));
      const first = await labels();
      expect([first.length, first.at(-1)]).toEqual([4, 'Something else…']);
      expect(first.some(l => l.startsWith('Cut the clamp'))).toBe(false);
      await rows.last().click(); await driver.settle();
      const then = await labels();
      expect(then.length).toBeLessThanOrEqual(4);
      expect(then.some(l => l.startsWith('Cut the clamp'))).toBe(true);
      expect(errors).toEqual([]);
      await page.close();
    }, 180000);
  }
  // Chosen again (OR-8618, the owner, 15 December: Tethys "just took me into westernesse"): its own kept game is taken
  // up at once, and a game kept at its address of another world is never continued there, nor this game's title shown.
  it('takes its own kept game up again, and never one of another world', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const door = `file://${join(site, 'index.html')}`;
    await page.goto(door);
    await page.locator('.world[href*="tethys"]').click();
    await page.waitForFunction(halcyon, undefined, { timeout: 60000 });
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!localStorage.getItem('kyrie.mono.v1.tethys.summary'), undefined,
      { timeout: 30000 });
    const titled = async () => {
      let seen = false;
      await page.goto(door);
      await page.locator('.world[href*="tethys"]').click();
      // This game's name anywhere to be seen, once the door is gone through (its own page names every world).
      const named = () => !location.pathname.endsWith('/index.html') && /westernesse/i.test(document.body.innerText);
      const watching = setInterval(() => {
        void page.evaluate(named).then(n => { seen ||= n; }, () => undefined);
      }, 100);
      await page.waitForFunction(halcyon, undefined, { timeout: 60000 });
      clearInterval(watching);
      return seen;
    };
    expect(await titled()).toBe(false);
    // Kept as another world's would be: its summary's title not Tethys's.
    await page.evaluate(() => {
      const about = JSON.parse(localStorage.getItem('kyrie.mono.v1.tethys.summary')!) as { title: string };
      localStorage.setItem('kyrie.mono.v1.tethys.summary', JSON.stringify({ ...about, title: 'Westernesse' }));
    });
    expect(await titled()).toBe(false);
    await page.close();
  }, 180000);
});
