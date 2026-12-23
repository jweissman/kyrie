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
});
