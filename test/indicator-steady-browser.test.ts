/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The Atlas's indicator is drawn the same whatever the hand, the keys or a press do (the owner's play, 9 December,
// OR-8093: hovering a row had brought its indicator to its full light; "it should always just be rendered the same
// regardless of hover states", for its light may come to mean something). On the begin menu's rows and the first
// scene's, its computed light, filter, fill, shadow and edge are read at rest, under the hand, at the keys and pressed:
// all four alike. The row's own ground may answer them; its mark does not.
class Steady {
  static look(page: Page, sel: string) {
    return page.evaluate(s => {
      const m = document.querySelector(`${s} > .row-mark`)!, c = getComputedStyle(m);
      return [c.opacity, c.filter, c.backgroundImage, c.backgroundColor, c.boxShadow, c.outlineStyle, c.transform]
        .join(' | ');
    }, sel);
  }
  // A row's mark in four states, the row named by its selector; pressed last, let go off the row so nothing is taken.
  static async states(page: Page, sel: string) {
    await page.mouse.move(2, 2);
    await page.waitForTimeout(300);
    const rest = await Steady.look(page, sel);
    await page.hover(sel);
    await page.waitForTimeout(300);
    const hand = await Steady.look(page, sel);
    await page.mouse.move(2, 2);
    await page.evaluate(s => document.querySelector<HTMLElement>(s)!
      .focus({ focusVisible: true } as FocusOptions), sel);
    await page.waitForTimeout(300);
    const keys = await Steady.look(page, sel);
    const b = (await page.locator(sel).boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(60);
    const pressed = await Steady.look(page, sel);
    return { rest, hand, keys, pressed };
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the indicator is drawn the same, whatever the hand does', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-steady-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });

  it('on the begin menu and in the first scene: at rest, under the hand, at the keys and pressed alike', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '' });
    await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
    await page.evaluate(() => (window as unknown as { kyrieMono: { idle(): Promise<unknown> } }).kyrieMono.idle());
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-action="begin"]')!.click());
    await page.waitForSelector('[data-mode="begin"]', { timeout: 2000 });
    const begin = await Steady.states(page, '.begin-menu [data-action="build"]');
    expect([begin.hand, begin.keys, begin.pressed]).toEqual([begin.rest, begin.rest, begin.rest]);
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-action="set-out-now"]')!.click());
    await page.waitForSelector('.stage[data-mode="explore"] [data-menu] .choice-row', { timeout: 20000 });
    // A row with an Atlas tone where the scene has one (its mark an image, said by its words), else its first.
    const sel = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.stage [data-menu] .choice-row')];
      const row = rows.find(r => r.querySelector(':scope > .row-mark[role="img"]')) ?? rows[0]!;
      row.setAttribute('data-steady', '');
      return '.stage [data-menu] .choice-row[data-steady]';
    });
    const scene = await Steady.states(page, sel);
    expect([scene.hand, scene.keys, scene.pressed]).toEqual([scene.rest, scene.rest, scene.rest]);
    await page.mouse.move(2, 2);
    await page.mouse.up();
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
});
