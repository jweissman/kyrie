import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { MonoBrowser } from './support/mono-browser';

interface Hall { play: { walk: { at: readonly [number, number]; goal?: unknown } } }

// Where whoever plays stands.
const at = async (page: Page): Promise<readonly [number, number]> =>
  page.evaluate(() => (window as unknown as { kyrieHall: Hall }).kyrieHall.play.walk.at);
// Put in the mouth of the rules, of how whoever plays stands, from now on.
const says = async (page: Page, what: object): Promise<void> => page.evaluate(more => {
  const { rules } = (window as unknown as { kyrieHall: { rules: { you: object } } }).kyrieHall;
  let you = rules.you;
  Object.defineProperty(rules, 'you', { get: () => you && { ...you, ...more }, set: (to: object) => { you = to; } });
}, what);

// Three bare floors as the arenas' page has them, the second of them the undercroft, whose stair leads up to the first.
const arenas = (): string => {
  const [over, under, last] = ['over', 'the-undercroft', 'last']
    .map(kind => ({ ...HallRoom.arena(), kind, name: `Arena ${kind}` }));
  const way = { at: HallRoom.start, facing: 0 }, all = [{ ...over, spawns: [{ ...way, id: 'stair' }] },
    { ...under, spawns: [{ ...way, id: 'up', to: { arena: 'over', way: 'stair' } }] }, last];
  return `window.kyrieArenas = ${JSON.stringify(all)};
    window.kyrieRules = ${JSON.stringify({ mage: { hp: 4, ac: 10, hit: 0, die: 4, plus: 0 } })};`;
};

// The plain hall played by the mouse alone, and by the keys alone (OR-14206, DR-703).
describe.skipIf(!process.env.KYRIE_BROWSER)('the plain hall by hand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, page: Page;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  const come = async (key = 'one'): Promise<void> => {
    page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/arenas/hall/index.html?key=${key}`);
    await page.waitForFunction(() => 'kyrieHall' in window);
  };
  // Come into, and seen: it is dark till its lights are drawn, and nobody walks in it before (OR-14311).
  const opened = async (key = 'one'): Promise<void> => come(key)
    .then(async () => page.locator('.hall-words:not([hidden])').waitFor({ state: 'attached' }));
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-hall-'));
    await SiteBuild.arenas(site);
    await SiteBuild.hall(site);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('the secondary button goes to a place, or leads while it is held; bare floor is nothing to the primary',
    async () => {
    await opened();
    await page.mouse.click(560 + 120, 400);
    await page.waitForTimeout(300);
    expect(await at(page)).toEqual([30, 20]);
    await page.mouse.click(560 + 120, 400, { button: 'right' });
    await page.waitForTimeout(900);
    expect((await at(page)).map(Math.round)).toEqual([33, 20]);
    await page.mouse.move(560, 700);
    await page.mouse.down({ button: 'right' });
    await page.waitForTimeout(600);
    await page.mouse.move(260, 400);
    await page.waitForTimeout(600);
    await page.mouse.up({ button: 'right' });
    const [x, y] = await at(page);
    expect(y).toBeGreaterThan(22);
    expect(x).toBeLessThan(32);
    await page.waitForTimeout(300);
    expect(await at(page)).toEqual([x, y]);
    await page.close();
  }, 30000);
  test('a press made while the hall is still dark leads to the place it was laid on', async () => {
    await come().then(async () => page.mouse.click(560 + 120, 400, { button: 'right' }));
    await page.waitForFunction(() => Math.round((window as unknown as { kyrieHall: Hall })
      .kyrieHall.play.walk.at[0]) === 33, undefined, { timeout: 9000 });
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
    await says(page, { ready: 1 });
    await page.waitForFunction(() => /^The ring is full/.test(document.querySelector('.hall-how')!.textContent!));
    await page.close();
  }, 30000);
  // The second level gives a charm, one of three. By its number a card is taken into the hand, and then put down.
  test('a run is played to its end: a card is taken by its key, what killed is named, and one press begins another',
    async () => {
    await opened('k45');
    // Without its lights: where no card draws them a run is twice as long as it is on the clock.
    await page.keyboard.press('x');
    const told = page.locator('.hall-told'), line = page.locator('.hall-line');
    await page.waitForFunction(() => /^5 of 5 hit points/.test(document.querySelector('.hall-line')!.textContent!));
    const cards: number[] = [];
    for (let i = 0; i < 400 && await told.getAttribute('data-laid') !== 'end'; i++) {
      if (await told.getAttribute('data-laid') === 'cards') {
        cards.push(await told.locator('.hall-card').count());
        const at = await line.textContent();
        await page.waitForTimeout(300);
        expect(await line.textContent()).toBe(at);
        await page.keyboard.press('1');
        if (await told.getAttribute('data-laid') === 'cards') { await page.keyboard.press('1'); }
      }
      await page.waitForTimeout(250);
    }
    expect(cards[0]).toBe(3);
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
    await says(page, { things: 1 });
    await how.filter({ hasText: 'I to put on what you have found.' }).waitFor();
    await page.keyboard.press('KeyI');
    await things.waitFor();
    const at = await line.textContent(), stood = await page.evaluate(() => document.title);
    await page.waitForTimeout(1300);
    expect(await line.textContent()).toBe(at);
    await page.locator('.build-line', { hasText: 'Staff, worn' }).click();
    await page.locator('.build-line', { hasText: /^Staff(?!, worn)/ }).waitFor();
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
    await opened('k53');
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
    // In the hand, and out of it again by Escape; and then along the lines, and down.
    for (const key of ['1', 'Escape', '1', '1']) { await page.keyboard.press(key); }
    await cards.waitFor({ state: 'hidden' });
    await page.close();
  }, 90000);
  // As the title has them: the arenas in a frame over it, which say to it when they are left (EncyclopediaOverlay).
  test('a run is among the places of the arenas behind the sword, and every way out of it leads up to the hall',
    async () => {
    await Bun.write(join(site, 'arenas/made/arenas.js'), arenas());
    await Bun.write(join(site, 'title.html'), '<iframe src="arenas/index.html" width="1000" height="700"></iframe>'
      + '<script>addEventListener("message", e => { document.title = e.data.kyrie; });</script>');
    page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.goto(`http://localhost:${server.port}/title.html`);
    const frame = page.frameLocator('iframe'), chosen = frame.locator('.arena-choice [aria-pressed="true"]');
    // The list of them is behind a key.
    await frame.locator('.arena-frame').press('l');
    await frame.getByRole('button', { name: 'Arena last' }).click();
    // By Escape their things are opened, and the way out is pressed for there; until it is light it is nothing.
    for (const back of ['Leave the run', '']) {
      await frame.getByRole('button', { name: 'Arena the-undercroft' }).click();
      await frame.locator('.hall-line').filter({ hasText: /^5 of 5 hit points/ }).waitFor();
      await frame.locator('.arena-frame:not([data-away])').waitFor();
      if (back) { await page.keyboard.press('Escape'); }
      await (back ? frame.getByRole('button', { name: back }) : frame.locator('.arena-away')).click();
      await chosen.filter({ hasText: 'Arena over' }).waitFor();
    }
    await frame.getByRole('button', { name: 'Back' }).click();
    await page.waitForFunction(() => document.title === 'arenas-away');
    await page.close();
  }, 60000);
});
