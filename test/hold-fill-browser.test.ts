/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// A finger on a row (the owner, 17 November, then 23 November, OR-185: no long presses; then 28 November, OR-1975:
// "they should be long touch, if only so that a single touch to inspect isn't conflated with long-press to commit"):
// where the engine says a choice is held (a consequential step of creation, data-press), a fill crosses the row while
// the finger is down and no ring is drawn round it; lifted early, the row is read (the note under the wheel is its)
// and nothing is taken; held past its time, it is taken and the page goes on. A row the engine does not hold (how one
// presents) is taken as the finger lifts, as any tap is. And a row's mark is one height in every state, at rest, under
// the hand and pressed.
class Fill {
  // How the touched row stands while the finger is down.
  static readonly look = (sel: string) => {
    const row = document.querySelector<HTMLElement>(sel)!, s = getComputedStyle(row);
    return { ring: document.querySelectorAll('.ix-reticle').length, image: s.backgroundImage,
      holding: row.hasAttribute('data-holding'), page: document.querySelector('.creation')?.getAttribute('data-page'),
      note: document.querySelector('.calling-note')?.getAttribute('data-note') === row.getAttribute('data-option') };
  };
  static async down(page: Page, sel: string) {
    const b = (await page.locator(sel).first().boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] });
    return cdp;
  }
  static marks(page: Page) {
    return page.evaluate(() => [...document.querySelectorAll('[data-menu] .choice-row > .row-mark')]
      .map(m => Math.round(m.getBoundingClientRect().height)));
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a finger on a row', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-fill-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('fills a held row while it is down; lifted early it reads, held it takes; a row not held is taken at a tap', async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage(), errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`file://${join(site, 'mono.html')}?world=a1&origin=lost&render=painted`);
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    // How one presents, the first step asked (the steps in the order of their weight, Presses.weight: d39fec89d), is
    // not held: a tap takes it.
    const sel = '[data-menu] .choice-row[data-option]';
    await page.waitForSelector(sel); await page.waitForTimeout(600);
    expect(await page.getAttribute('.creation', 'data-page')).toBe('presenting');
    expect(await page.getAttribute(sel, 'data-press')).toBe(null);
    let cdp = await Fill.down(page, sel);
    await page.waitForTimeout(120);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'presenting',
      null, { timeout: 4000 });
    // On past the sign and the standing, whose rows have no pages of their own, to the calling, a hero's.
    for (const row of ['sign_ship', 'hero']) {
      const from = await page.getAttribute('.creation', 'data-page');
      await MonoDriver.enter(page, `[data-option="${row}"]`);
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, from,
        { timeout: 5000 });
    }
    // A row of it (held): down a moment, it fills; lifted, the note is its own and it stays.
    const held = await page.getAttribute('.creation', 'data-page');
    await page.waitForSelector(sel); await page.waitForTimeout(600);
    expect(await page.getAttribute(sel, 'data-press')).toBe('hold');
    cdp = await Fill.down(page, sel);
    await page.waitForTimeout(250);
    const mid = await page.evaluate(Fill.look, sel);
    expect([mid.ring, mid.holding, mid.page]).toEqual([0, true, held]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(700);
    const read = await page.evaluate(Fill.look, sel);
    expect([read.holding, read.page, read.note]).toEqual([false, held, true]);
    // Held past its time, the row it opened is taken: the page goes on.
    cdp = await Fill.down(page, sel);
    await page.waitForTimeout(900);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(h => document.querySelector('.creation')?.getAttribute('data-page') !== h, held,
      { timeout: 4000 });
    expect(errors).toEqual([]);
    await context.close();
  }, 300000);

  it('keeps every row mark one height, at rest, under the hand and pressed', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.waitForTimeout(400);
    const rest = await Fill.marks(page);
    expect(rest.length).toBeGreaterThan(1);
    const b = (await page.locator('[data-menu] .choice-row').nth(1).boundingBox())!;
    await page.mouse.move(b.x + 40, b.y + b.height / 2); await page.waitForTimeout(250);
    const over = await Fill.marks(page);
    await page.mouse.down(); await page.waitForTimeout(120);
    const pressed = await Fill.marks(page);
    await page.mouse.move(2, 2); await page.mouse.up();
    expect(new Set([...rest, ...over, ...pressed]).size).toBe(1);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
