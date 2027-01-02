import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// One press on the title's book opens the encyclopedia (OR-8653, the owner, 15 December: a single click on it "never
// opens it"): as the title is still coming up after the studio's mark, when a press on anything but a way in only
// brings the ways in (TitlePage.useBeat: the rail's marks were not counted among them until 16 December), and once it
// stands. Its front door comes over the title: it had been a window of its own, refused without a word in an app's page
// or a framed one. By a mouse at a desktop's size and by a finger on a phone, each press where the mark is, once.
class Book {
  static readonly mark = '.title-rail [data-action="encyclopedia"]';
  // Where the mark is, laid out though the title is still coming up.
  static at(page: Page) {
    return page.evaluate(mark => {
      const r = document.querySelector(mark)!.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, Book.mark);
  }
  // Pressed once there as the title is at that beat: the page that stands a moment after.
  static async pressed(page: Page, beat: 'reveal' | 'ready', touch: boolean): Promise<string | null> {
    await page.waitForFunction(b => !!document.querySelector(`.beat-${b}`), beat, { polling: 10, timeout: 60000 });
    const { x, y } = await Book.at(page);
    await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y, { delay: 60 }));
    const door = await page.waitForSelector('.enc-overlay iframe', { timeout: 5000 }).catch(() => null);
    return door ? await door.getAttribute('src') : page.getAttribute('[data-mode]', 'data-mode');
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('the title\'s book', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-book-press-'));
    await SiteBuild.site(site);
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([['a mouse', 1280, 800], ['a finger', 390, 844]] as const)('opens at one press of %s', async (_, width, height) => {
    const touch = width < 900, opened: string[] = [];
    for (const beat of ['reveal', 'ready'] as const) {
      const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, pointer: touch, query: '?ident' });
      opened.push(`${beat}: ${await Book.pressed(page, beat, touch)}`);
      expect(errors).toEqual([]);
      await page.close();
    }
    expect(opened).toEqual(['reveal', 'ready'].map(beat => `${beat}: encyclopedia/index.html`));
  }, 240000);
  // The sword beside it (DR-686, OR-14119) opens the arenas over the title in the same way: by a mouse and by the keys,
  // in either dress, or by a finger; put away by Escape or by its own Back, the keys on the mark again. Nothing of them
  // is asked for before it is pressed, as the page is opened from its file, and nothing the browser keeps of the game
  // is touched.
  it.each([['painted', 1280, 800], ['spectrum', 1280, 800], ['painted', 390, 844]] as const)(
    'has a sword beside it that opens the arenas and comes back (%s, %i wide)', async (dress, width, height) => {
      const touch = width < 900, mark = '[data-action="arenas"]', asked: string[] = [];
      const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, pointer: touch, query: `?render=${dress}` });
      page.on('request', r => { if (r.url().includes('/arenas/')) { asked.push(r.url()); } });
      const kept = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage)
        .filter(([key]) => !key.startsWith('kyrie.flight')).sort()));
      const on = () => page.evaluate(() => document.activeElement?.getAttribute('data-action'));
      await page.waitForSelector(mark, { state: 'visible', timeout: 60000 });
      const before = await kept();
      expect(asked).toEqual([]);
      for (const by of touch ? ['press'] : ['press', 'Enter']) {
        if (by === 'Enter') { await page.focus(mark); await page.keyboard.press('Enter'); }
        else if (touch) { await page.tap(mark); } else { await page.click(mark); }
        const away = page.frameLocator('.enc-overlay iframe').locator('.arena-away');
        await away.waitFor({ timeout: 5000 });
        if (by === 'Enter') { await page.keyboard.press('Escape'); } else { await (touch ? away.tap() : away.click()); }
        await page.waitForSelector('.enc-overlay', { state: 'detached', timeout: 5000 });
        expect(await on()).toBe('arenas');
      }
      expect([errors, await kept()]).toEqual([[], before]);
      await page.close();
    }, 120000);
  // Over the web it is begun before it is pressed (ArenasAhead, OR-14392), once the title has stood: seen by nobody,
  // with the keys still the title's and not a frame of it drawn; and the press shows that same page, which takes them.
  it.each(['painted', 'spectrum'])('has the sword\'s page made ready behind the title (%s)', async dress => {
    const serve = Bun.serve({ port: 0, fetch: r => SiteBuild.serve(site, r) });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      // Every frame that a page under the title asks for is counted.
      await page.addInitScript(() => {
        const own = window as unknown as { frames_: number }, asks = window.requestAnimationFrame.bind(window);
        own.frames_ = 0;
        window.requestAnimationFrame = f => asks(t => { own.frames_++; f(t); });
      });
      await page.goto(`http://localhost:${serve.port}/mono.html?render=${dress}&strict`);
      const ahead = await page.waitForSelector('.enc-ahead iframe', { state: 'attached', timeout: 60000 });
      const floor = (await ahead.contentFrame())!;
      const count = () => floor.evaluate(() => (window as unknown as { frames_: number }).frames_);
      await floor.waitForSelector('.arena-away', { state: 'attached', timeout: 60000 });
      expect(await ahead.isVisible()).toBe(false);
      expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('IFRAME');
      await page.waitForTimeout(1500);
      const unseen = await count();
      await page.waitForTimeout(500);
      expect(await count()).toBe(unseen);
      await page.click('[data-action="arenas"]');
      await page.waitForSelector('.enc-overlay iframe', { timeout: 5000 });
      await page.waitForFunction(() => document.activeElement?.tagName === 'IFRAME', null, { timeout: 5000 });
      await floor.waitForFunction(n => (window as unknown as { frames_: number }).frames_ > n + 5, unseen,
        { timeout: 20000 });
      expect([await ahead.isVisible(), await page.locator('.enc-ahead').count()]).toEqual([true, 0]);
      await page.keyboard.press('Escape');
      await page.waitForSelector('.enc-overlay', { state: 'detached', timeout: 5000 });
      expect([errors, await page.evaluate(() => document.activeElement?.getAttribute('data-action'))]).toEqual([[], 'arenas']);
      await page.close();
    } finally { await serve.stop(true); }
  }, 120000);
  // A trial is the fight's own page in the book's own frame (OR-12920): watched, held, and gone back from to the entry
  // it was opened at, what the browser keeps of the game untouched.
  it('plays a trial in its frame, holds it, and comes back to the entry', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?ident' });
    const kept = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage)
      .filter(([key]) => !key.startsWith('kyrie.flight')).sort()));
    await Book.pressed(page, 'ready', false);
    const before = await kept(), frame = page.frames().find(f => f !== page.mainFrame())!;
    await frame.goto(`file://${join(site, 'encyclopedia', 'species-owlbear.html')}`);
    await frame.click('.trial a >> nth=0');
    // In the game's own dress, which is the Spectrum's where none is chosen.
    const row = (move: string) => `[data-row="trial:${move}"]`;
    await frame.click(row('hold'), { timeout: 60000 });
    await frame.waitForSelector(row('go'), { timeout: 5000 });
    const rows = await frame.locator('[data-control="zx-row"]').evaluateAll(all => all.map(r => (r as HTMLElement).dataset.row));
    expect([rows, errors, await kept()]).toEqual([['go', 'next', 'again', 'book'].map(m => `trial:${m}`), [], before]);
    await frame.click(row('book'));
    await frame.waitForSelector('#species-owlbear', { timeout: 10000 });
    expect(frame.url()).toEndWith('/species-owlbear.html');
    await page.close();
  }, 120000);
});
