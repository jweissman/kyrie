/// <reference lib="dom" />
// The backstage's tabs, one navigation instrument (OR-306, the owner's playtests of 23-24 November: "a standard
// navigation instrument, at a fixed hard top, cycled by left/right"): from any page of the Book, the right arrow opens
// the next page and the left the one before, round again at the ends; the tabs stand at the same place at the top on
// every page, however each page runs. At a desk's size and a phone's. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Turned } from './support/turned';
import { SetOut } from './support/set-out';

const at = (page: Page) => page.evaluate(() => {
  const on = document.querySelector<HTMLElement>('.sheet-key[aria-pressed="true"]');
  const r = document.querySelector('.sheets')!.getBoundingClientRect();
  return { view: on?.dataset.view, top: Math.round(r.top), left: Math.round(r.left) };
});
describe.skipIf(!process.env.KYRIE_BROWSER)('the backstage tabs', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-tabs-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  // One life for both sizes (Turned: each page of the Book measured at each, the screen turned between them), on the
  // earned stage, where the journal and the rest of the Book are (OR-1245); it had begun a life a size.
  const sizes = [[1280, 800], [390, 844]] as const;
  it('are cycled by left and right, fixed at the top, at 1280×800 and 390×844', async () => {
    const { page, driver, errors } = await MonoBrowser.page(browser, { width: sizes[0][0], height: sizes[0][1] },
      { site, pointer: false, query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await driver.settle();
    await driver.mode('j');
    await page.waitForSelector('.sheet-key[aria-pressed="true"][data-view="journal"]');
    const seen = [await Turned.each(page, sizes, () => at(page))];
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) {
      await page.keyboard.press(key); await driver.settle(); seen.push(await Turned.each(page, sizes, () => at(page)));
    }
    // The tabs as drawn (the Book's pages are what is earned: the pack folded into the company's page, OR-1685), each
    // the next by the right arrow and round again at the end, the one before by the left.
    const tabs = await page.locator('.sheet-key').evaluateAll(es => es.map(e => (e as HTMLElement).dataset.view));
    expect(tabs.length).toBeGreaterThan(2);
    const from = tabs.indexOf('journal'), turn = (k: number) => tabs[(from + k + tabs.length * 4) % tabs.length];
    expect(seen.map(s => s.map(x => x.view))).toEqual([0, 1, 2, 3, 4, 3].map(k => sizes.map(() => turn(k))));
    // At each size, the tabs at one place on every page.
    for (const [i] of sizes.entries()) { expect(new Set(seen.map(s => `${s[i]!.top},${s[i]!.left}`)).size).toBe(1); }
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
