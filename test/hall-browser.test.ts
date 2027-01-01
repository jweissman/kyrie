import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { MonoBrowser } from './support/mono-browser';

interface Hall { play: { offers?: readonly string[]; walk: { at: readonly [number, number]; goal?: unknown } } }

// The plain hall played by the mouse alone, and by the keys alone (OR-14206, DR-703).
describe.skipIf(!process.env.KYRIE_BROWSER)('the plain hall by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const at = async (): Promise<readonly [number, number]> =>
    page.evaluate(() => (window as unknown as { kyrieHall: Hall }).kyrieHall.play.walk.at);
  const come = async (key = 'one'): Promise<void> => {
    page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/arenas/hall/index.html?key=${key}`);
    await page.waitForFunction(() => 'kyrieHall' in window);
  };
  // Come into, and seen: it is dark till its lights are drawn, and nobody walks in it before (OR-14311).
  const opened = async (key = 'one'): Promise<void> => {
    await come(key);
    await page.locator('.hall-words:not([hidden])').waitFor({ state: 'attached' });
  };
  // Put in the mouth of the rules, of how whoever plays stands, from now on.
  const says = async (what: object): Promise<void> => page.evaluate(more => {
    const { rules } = (window as unknown as { kyrieHall: { rules: { you: object } } }).kyrieHall;
    let you = rules.you;
    Object.defineProperty(rules, 'you', { get: () => you && { ...you, ...more }, set: (to: object) => { you = to; } });
  }, what);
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
  test('a press made while the hall is still dark leads to the place it was laid on', async () => {
    await come();
    await page.mouse.click(560 + 120, 400, { button: 'right' });
    await page.waitForFunction(() =>
      Math.round((window as unknown as { kyrieHall: Hall }).kyrieHall.play.walk.at[0]) === 33, undefined, { timeout: 9000 });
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
  test('how to walk is told until the first step, and of the ring once it is full (OR-14059)', async () => {
    await opened();
    const how = async (): Promise<string> => page.locator('.hall-how').innerText();
    await page.waitForFunction(() => /walk/.test(document.querySelector('.hall-how')!.textContent!));
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyD');
    expect(await how()).toBe('');
    await says({ ready: 1 });
    await page.waitForFunction(() => /^The ring is full/.test(document.querySelector('.hall-how')!.textContent!));
    await page.close();
  }, 30000);
  test('a run is played to its end: a card is taken by its key, what killed is named, and one press begins another',
    async () => {
    await opened('k94');
    const told = page.locator('.hall-told'), line = page.locator('.hall-line');
    await page.waitForFunction(() => /^5 of 5 hit points/.test(document.querySelector('.hall-line')!.textContent!));
    const cards: number[] = [];
    for (let i = 0; i < 400 && await told.getAttribute('data-laid') !== 'end'; i++) {
      if (await told.getAttribute('data-laid') === 'cards') {
        // As many as the books have a mage learn at that level (test/hall-run): two at the second.
        const many = await page.evaluate(() =>
          (window as unknown as { kyrieHall: Hall }).kyrieHall.play.offers!.length);
        expect(await told.locator('button').count()).toBe(many);
        cards.push(many);
        const at = await line.textContent();
        await page.waitForTimeout(300);
        expect(await line.textContent()).toBe(at);
        await page.keyboard.press('1');
      }
      await page.waitForTimeout(250);
    }
    expect(cards[0]).toBe(2);
    expect(await told.innerText()).toMatch(/killed you|bled to death/);
    await page.waitForTimeout(700);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /0:0[1-3]$/.test(document.querySelector('.hall-line')!.textContent!));
    expect(await told.isVisible()).toBe(false);
    await page.close();
  }, 120000);
  test('I opens what they wear and carry over the hall, which stands still, and goes on from there (OR-14294)', async () => {
    await opened();
    const line = page.locator('.hall-line'), things = page.locator('.hall-things'), how = page.locator('.hall-how');
    await line.filter({ hasText: /0:01$/ }).waitFor();
    // Nothing is found in the hall yet: the rules' word for it is put in their mouth.
    await says({ things: 1 });
    await how.filter({ hasText: 'I to put on what you have found.' }).waitFor();
    await page.keyboard.press('KeyI');
    await things.waitFor();
    const at = await line.textContent(), stood = await page.evaluate(() => document.title);
    await page.waitForTimeout(1300);
    expect(await line.textContent()).toBe(at);
    await page.locator('[data-cell="weapon"]').dblclick();
    await page.locator('.pack-tile', { hasText: 'Staff' }).waitFor();
    await page.keyboard.press('Escape');
    await things.waitFor({ state: 'hidden' });
    expect([await page.evaluate(() => document.title), await how.innerText()]).toEqual([stood,
      expect.not.stringContaining('found')]);
    await page.waitForFunction(was => document.querySelector('.hall-line')!.textContent !== was, at);
    await page.keyboard.press('Tab');
    await things.waitFor();
    await page.keyboard.press('Tab');
    await things.waitFor({ state: 'hidden' });
    await page.close();
  }, 30000);
  test('their things open over a card, which waits, and no number of Escapes leaves the run', async () => {
    await opened('k94');
    const things = page.locator('.hall-things'), cards = page.locator('.hall-told[data-laid="cards"]');
    await cards.waitFor({ timeout: 60000 });
    const at = await page.locator('.hall-line').textContent(), said = await cards.innerText();
    for (const [opens, shuts] of [['Tab', 'Escape'], ['Escape', 'Escape'], ['KeyI', 'KeyI']] as const) {
      await page.keyboard.press(opens);
      await things.waitFor();
      // No card is taken by its key while it is not seen.
      await page.keyboard.press('1');
      await page.keyboard.press(shuts);
      await things.waitFor({ state: 'hidden' });
      expect(await cards.innerText()).toBe(said);
    }
    expect(await page.locator('.hall-line').textContent()).toBe(at);
    await page.keyboard.press('1');
    await cards.waitFor({ state: 'hidden' });
    await page.close();
  }, 90000);
  // As the title has them: the arenas in a frame over it, which say to it when they are left (EncyclopediaOverlay).
  test('the hall is among the places of the arenas behind the sword, and the way back leads to the one it was left from',
    async () => {
    const two = ['one', 'two'].map(kind => ({ ...HallRoom.arena(), kind, name: `Arena ${kind}` }));
    await Bun.write(join(site, 'arenas/made/arenas.js'), `window.kyrieArenas = ${JSON.stringify(two)};`);
    await Bun.write(join(site, 'title.html'), '<iframe src="arenas/index.html" width="1000" height="700"></iframe>'
      + '<script>addEventListener("message", e => { document.title = e.data.kyrie; });</script>');
    page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/title.html`);
    const frame = page.frameLocator('iframe'), chosen = frame.locator('.arena-choice [aria-pressed="true"]');
    await frame.getByRole('button', { name: 'Arena two' }).click();
    // By Escape their things are opened, and the way out is pressed for there.
    const escapes = async (): Promise<void> => {
      await page.keyboard.press('Escape');
      await frame.getByRole('button', { name: 'Leave the hall' }).click();
    };
    for (const back of [escapes, async () => frame.locator('#hall-away').click()]) {
      await frame.getByRole('button', { name: 'Rats in the hall' }).click();
      await frame.locator('.hall-line').filter({ hasText: /^5 of 5 hit points/ }).waitFor();
      await back();
      await chosen.waitFor();
      expect(await chosen.textContent()).toBe('Arena two');
    }
    await frame.getByRole('button', { name: 'Back to the title' }).click();
    await page.waitForFunction(() => document.title === 'arenas-away');
    await page.close();
  }, 60000);
});
