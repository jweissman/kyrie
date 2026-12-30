/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// A long press's commitment secure on creation's sign and background pages (OR-91, the owner, 18 November: "I had to
// long-click commit several times for it to advance past the horoscope page, and similar issues with the background
// selection"). A row held with a real pointer (down, held past the hold's time, up), as a hand holds it: whether the
// page went on at the first hold, and whether what was pressed moved under the hand while it was held (its box before,
// during and after, and the layout shifts the page reported meanwhile). It fails where one hold was not enough; what
// moved is said beside it, as the probe's evidence. At a laptop's size and a phone's.
// And by a second press (OR-11208, the wanderer's run of 24 December): each of these steps says "hold it, or press it
// again, to take it", and a second click or tap had only read the row again, in either dress, however often.
interface Held { page: string; holds: number; moved: number; shifts: number; boxes: number[][] }
class Holding {
  static at(page: Page) { return page.getAttribute('.creation', 'data-page'); }
  // On to a step, the first of each step before it held by the keys (as test/naming-browser goes).
  static async to(page: Page, step: string) {
    for (let i = 0; i < 14 && await Holding.at(page) !== step; i++) {
      const was = await Holding.at(page);
      // Past the standing by the hero's card: a commoner is asked no calling (OR-8850).
      await MonoDriver.enter(page, '.composed-rows [data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, was,
        { timeout: 8000 });
    }
    expect(await Holding.at(page)).toBe(step);
  }
  // The making walked by two presses of a row at each step that is held, as a mouse or a finger makes them: each step,
  // whether the first press left it standing, and whether the second took it and nothing of the step it brought. The
  // click of a tap comes after it is let go, and had turned the perks' page under it (the Spectrum, 390x844).
  static async twice(page: Page, zx: boolean, finger: boolean): Promise<[string, boolean, boolean][]> {
    const row = zx ? '.zx-row[data-press="hold"]' : '.composed-rows [data-press="hold"]:not([data-option="set-out"])';
    const step = () => zx ? page.locator('.zx-title').innerText() : Holding.at(page).then(s => s ?? '');
    const press = async () => {
      const at = page.locator(row).first();
      if (finger) { await at.tap(); } else { await at.click(); }
    };
    // Whether the step goes on: soon enough to say that a press read, or as long as a slow page takes to say it took.
    const goes = (was: string, timeout: number) => page.waitForFunction(([z, w]) => (z
      ? (document.querySelector('.zx-title') as HTMLElement | null)?.innerText
      : document.querySelector('.creation')?.getAttribute('data-page')) !== w, [zx, was] as const, { timeout })
      .then(() => true, () => false);
    // As a step comes: on its first page, no row read or armed.
    const fresh = async () => !zx || (await page.waitForTimeout(400), await page.evaluate(() =>
      !document.querySelector('.zx-row.armed') && !/\((?!1 of)\d+ of/.test((document.querySelector('.zx-rows') as HTMLElement).innerText)));
    const met: [string, boolean, boolean][] = [];
    // The first step's by one press; each after it, till the life is made (setting out alone is left).
    await page.waitForSelector(zx ? '.zx-title:has-text("Step 1 of")' : '.composed-rows [data-option]', { timeout: 60000 });
    await page.locator(zx ? '.zx-row' : '.composed-rows [data-option]').first().click();
    await page.waitForSelector(row);
    for (let i = 0; i < 12 && await page.locator(row).count(); i++) {
      // A card of the draw is turned over by its first press, and is held from then (CardDraw).
      if (zx && await page.locator('.zx-row').first().getAttribute('data-press') === null) {
        await page.locator('.zx-row').first().click();
        // Turned when the engine says so, which may be drawing a country meanwhile: pressed before, the first row
        // held was the one that sets the cards aside.
        await page.waitForFunction(() => document.querySelector('.zx-row')?.getAttribute('data-press') === 'hold', null,
          { timeout: 30000 });
      }
      const was = await step();
      await press();
      const read = !await goes(was, 800);
      await press();
      met.push([was, read, await goes(was, 30000) && await fresh()]);
      if (!met.at(-1)![2]) { break; }
    }
    return met;
  }
  static box(page: Page, selector: string): Promise<number[]> {
    return page.locator(selector).first().evaluate(e => { const r = e.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
  }
  // The row held by the hand until the page goes on, up to three holds: how many it took, and what moved.
  static async hold(page: Page): Promise<Held> {
    const step = (await Holding.at(page))!, row = '.composed-rows [data-option]:not([data-option="more"]):not(:disabled)';
    await page.evaluate(() => {
      const w = window as unknown as { shifts: number };
      w.shifts = 0;
      new PerformanceObserver(l => { w.shifts += l.getEntries().length; }).observe({ type: 'layout-shift' });
    });
    const boxes: number[][] = [];
    let holds = 0;
    for (; holds < 3 && await Holding.at(page) === step; holds++) {
      const before = await Holding.box(page, row);
      boxes.push(before);
      await page.mouse.move(before[0]! + before[2]! / 2, before[1]! + before[3]! / 2);
      // Held past the hold the engine asks of the row (its --hold), as a hand holds it.
      const ms = await MonoDriver.holds(page.locator(row).first());
      await page.mouse.down();
      await page.waitForTimeout(ms / 2);
      if (await Holding.at(page) === step) { boxes.push(await Holding.box(page, row)); }
      await page.waitForTimeout(ms / 2);
      await page.mouse.up();
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, step,
        { timeout: 2500 }).catch(() => undefined);
    }
    const shifts = await page.evaluate(() => (window as unknown as { shifts: number }).shifts);
    const moved = Math.max(0, ...boxes.slice(1).map(b => Math.hypot(b[0]! - boxes[0]![0]!, b[1]! - boxes[0]![1]!)));
    return { page: step, holds: await Holding.at(page) === step ? holds + 1 : holds, moved: Math.round(moved), shifts,
      boxes };
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a long press on creation\'s pages', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-hold-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1280, 800], [390, 844]] as const)('at %ix%i commits the sign and the calling at the first hold',
    async (width, height) => {
      const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=lost' });
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      const held: Held[] = [];
      // The sign and the calling (no drawn country asks the life before since d39fec89d: making.json's unasked).
      for (const step of ['sign', 'calling']) {
        await Holding.to(page, step);
        held.push(await Holding.hold(page));
      }
      console.log(`HOLD ${width}x${height} ${JSON.stringify(held)}`);
      // Each page went on at its first hold (more than three, or none, is told as four).
      expect(held.map(h => [h.page, h.holds])).toEqual([['sign', 1], ['calling', 1]]);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  it.each([['spectrum', 1280, 800], ['spectrum', 390, 844], ['painted', 1280, 800], ['painted', 390, 844]] as const)(
    'in the %s dress at %ix%i takes each held choice at a second press of it, by a mouse or a finger',
    async (render, width, height) => {
      const zx = render === 'spectrum', finger = width < 600;
      const { page, errors } = await MonoBrowser.page(browser, { width, height },
        { site, pointer: finger, query: `?world=a1&origin=lost&render=${render}` });
      await page.waitForSelector(zx ? '.zx-row' : '[data-mode="create"]', { timeout: 120000 });
      const met = await Holding.twice(page, zx, finger);
      console.log(`TWICE ${render} ${width} ${JSON.stringify(met)}`);
      expect(met.length).toBeGreaterThan(3);
      expect(met.filter(([, read, took]) => !read || !took)).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
});
