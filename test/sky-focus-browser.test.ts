/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { SkyDrift } from '../web/reader/creation/sky-drift';

// The sky holds its focus, where it should be (the owner, 2 December, after a playtest: "Zoomed targets are incorrectly
// positioned, sometimes appearing approximately 500 pixels above where they should be. Elements are cut off by the
// viewport ... The instrument sometimes begins zooming toward an object and then immediately returns to the full view
// ... It should not automatically undo its own focus state"; OR-7180, OR-7181). On the sign's step of making a life,
// painted, at a desk's size with a mouse and a phone's with a finger: a sign drawn up is in the window every frame of
// its drift and comes to rest at its anchor (the open sky beside the rows; on a phone, the top of the sky's window);
// it stays drawn up while the hand goes to the sky to look at it, while its note changes, while the page is drawn
// again and while the window is resized, through a change of mind mid-drift; and only a deliberate return lets it go.
// Every event of its attention is read from the page's log (window.__attention), so a failure names what moved the
// focus.
type Box = { x: number; y: number; width: number; height: number };
class Sky {
  static async sign(page: Page) {
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    for (let i = 0; i < 10 && await page.getAttribute('.creation', 'data-page') !== 'sign'; i++) {
      const where = await page.getAttribute('.creation', 'data-page');
      await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
        { timeout: 5000 });
    }
    expect(await page.getAttribute('.creation', 'data-page')).toBe('sign');
  }
  static zoom(page: Page) { return page.evaluate(() => document.querySelector('.observatory')?.getAttribute('data-zoom') ?? ''); }
  static log(page: Page) {
    return page.evaluate(() => JSON.stringify((window as unknown as { __attention?: unknown[] }).__attention
      ?.slice(-12) ?? []));
  }
  // The sign's hit circle (its field's whole round) on the screen, every frame for a while.
  static frames(page: Page, id: string, ms: number) {
    return page.evaluate(([i, long]) => new Promise<{ t: number; box: Box; zoom: string }[]>(done => {
      const out: { t: number; box: Box; zoom: string }[] = [], t0 = performance.now();
      const read = (t: number) => {
        const r = document.querySelector(`.obs-sign[data-sign="${i}"] .obs-hit`)!.getBoundingClientRect();
        out.push({ t: t - t0, box: { x: r.x, y: r.y, width: r.width, height: r.height },
          zoom: document.querySelector('.observatory')?.getAttribute('data-zoom') ?? '' });
        if (t - t0 < (long as number)) { requestAnimationFrame(read); } else { done(out); }
      };
      requestAnimationFrame(read);
    }), [id, ms] as const);
  }
  static inside(b: Box, w: number, h: number, slack = 1) {
    return b.x >= -slack && b.y >= -slack && b.x + b.width <= w + slack && b.y + b.height <= h + slack;
  }
  static async hit(page: Page, id: string): Promise<Box> {
    return (await page.locator(`.obs-sign[data-sign="${id}"] .obs-hit`).boundingBox())!;
  }
  // Where the page says a sign drawn up stands: its middle and its field's size, in the window's pixels.
  static async anchor(page: Page) {
    const a = await page.getAttribute('.observatory', 'data-anchor');
    return a ? a.split(' ').map(Number) as [number, number, number] : undefined;
  }
  static async row(page: Page, n: number) {
    const row = page.locator('.composed-rows [data-option]').nth(n);
    return { row, id: (await row.getAttribute('data-option'))! };
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the sky holds its focus, where it should be', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    // A site already built may be named (a rerun, or the same spec against another build); else one is built.
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-sky-focus-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });

  it('at a desk: drawn up in the window every frame, at rest at its anchor, held until let go', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=kite' });
    await Sky.sign(page);
    await page.mouse.move(8, 792);
    // A sign low on the ring, which the old lens swung farthest out of the window on its way.
    const { row, id } = await Sky.row(page, 9);
    await row.hover();
    const frames = await Sky.frames(page, id, SkyDrift.ms + 600);
    const out = frames.filter(f => !Sky.inside(f.box, 1280, 800));
    expect([id, out.length, out[0] && JSON.stringify(out[0])]).toEqual([id, 0, undefined]);
    // At rest at its anchor, the open sky beside the rows: in the window, clear of the rows and the question.
    const box = await Sky.hit(page, id), anchor = await Sky.anchor(page);
    expect(anchor).toBeDefined();
    const [ax, ay] = anchor!;
    expect([Math.abs(box.x + box.width / 2 - ax) <= 4, Math.abs(box.y + box.height / 2 - ay) <= 4])
      .toEqual([true, true]);
    const col = (await page.locator('.composed-col').boundingBox())!, ask = (await page.locator('h1.ask').boundingBox())!;
    expect([box.x + box.width <= col.x, box.y >= ask.y + ask.height, box.width > 200]).toEqual([true, true, true]);
    // The hand goes to the sky to look at it; minutes pass, as far as the page is concerned.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
    await page.waitForTimeout(4000);
    expect([await Sky.zoom(page), await page.getAttribute('.observatory', 'data-attention'), await Sky.log(page)])
      .toEqual([id, 'sustained', expect.any(String)]);
    // The page drawn again (an option changed, every row drawn anew): the focus stands.
    await page.evaluate(() => (window as unknown as { kyrieMono: { spectrumColour(c: string): void } }).kyrieMono.spectrumColour('plain'));
    await page.waitForTimeout(600);
    expect([await Sky.zoom(page), await Sky.log(page)]).toEqual([id, expect.any(String)]);
    // Only a deliberate return lets it go: Escape, and it stays on the step.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.observatory')?.getAttribute('data-zoom') === '');
    expect(await page.getAttribute('.creation', 'data-page')).toBe('sign');
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);

  it('at a desk: a change of mind mid-drift, the note changing, and a resize, never leave the window or the focus', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=kite' });
    await Sky.sign(page);
    await page.mouse.move(8, 792);
    const a = await Sky.row(page, 2), b = await Sky.row(page, 7), c = await Sky.row(page, 10);
    // Rapid acts: one row, another a moment into its drift, a third soon after; each its entry (the note).
    await a.row.hover(); await page.waitForTimeout(600);
    await b.row.hover(); await page.waitForTimeout(300);
    await c.row.hover();
    // From wherever the drift to the second had got to, the third comes straight to its anchor: never farther from it
    // than the frame before (the old lens, eased by the stylesheet from where the swing had put it, went out and back).
    const frames = await Sky.frames(page, c.id, SkyDrift.ms + 600), [cx0, cy0] = (await Sky.anchor(page))!;
    const far = frames.filter(f => f.zoom === c.id)
      .map(f => Math.hypot(f.box.x + f.box.width / 2 - cx0, f.box.y + f.box.height / 2 - cy0));
    const back = far.findIndex((d, i) => i > 0 && d > far[i - 1]! + 1);
    expect([back, back >= 0 ? far.slice(Math.max(0, back - 2), back + 2).map(Math.round) : []]).toEqual([-1, []]);
    expect(Sky.inside(frames.at(-1)!.box, 1280, 800)).toBe(true);
    expect(await page.getAttribute('.composed-rows [data-region="entry"]', 'data-entry')).toBe(c.id);
    expect(await Sky.zoom(page)).toBe(c.id);
    // The window resized while it is drawn up: it goes on to where it now stands, and stays drawn up.
    await page.setViewportSize({ width: 1100, height: 720 });
    await page.waitForTimeout(SkyDrift.ms + 600);
    const box = await Sky.hit(page, c.id), [ax, ay] = (await Sky.anchor(page))!;
    expect([await Sky.zoom(page), Sky.inside(box, 1100, 720), Math.abs(box.x + box.width / 2 - ax) <= 4,
      Math.abs(box.y + box.height / 2 - ay) <= 4]).toEqual([c.id, true, true, true]);
    // The hand off every row, a while: it holds.
    await page.mouse.move(40, 700, { steps: 4 });
    await page.waitForTimeout(3600);
    expect([await Sky.zoom(page), await Sky.log(page)]).toEqual([c.id, expect.any(String)]);
    // All twelve lets it go.
    await page.locator('.sky-out').click();
    await page.waitForFunction(() => document.querySelector('.observatory')?.getAttribute('data-zoom') === '');
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);

  it('on a phone: the sign a finger reads stands in the sky\'s window, in view, at its top', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 390, height: 844 }, { site, pointer: true, query: '?world=kite' });
    await Sky.sign(page);
    for (const n of [7, 10, 1]) {
      const { row, id } = await Sky.row(page, n);
      await row.tap();
      await page.waitForTimeout(SkyDrift.ms + 600);
      const win = (await page.locator('.sky-window').boundingBox())!, box = await Sky.hit(page, id);
      const lit = await page.evaluate(() => document.querySelector('.obs-sign.lit')?.getAttribute('data-sign'));
      expect([id, lit, Sky.inside(win, 390, 844), Math.abs(box.x + box.width / 2 - (win.x + win.width / 2)) <= 4,
        box.y + box.height / 2 >= win.y, box.y + box.height / 2 <= win.y + win.height])
        .toEqual([id, id, true, true, true, true]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
