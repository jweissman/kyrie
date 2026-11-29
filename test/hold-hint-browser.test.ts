import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// "Hold" said on one row at a time (the owner, 18 November, OR-87), then on none (OR-169, OR-185: no long presses),
// and now said by the engine of every consequential choice of creation (OR-1975; the owner, 28 November: "a single
// touch to inspect isn't conflated with long-press to commit"), alike for the mouse and the keys: a short click on a
// held row reads it and stays, its page opened; Enter pressed and let up reads it; Enter held takes it, and the page
// goes on; a row the engine does not hold (how one presents) goes on at a short click. No row says Hold in words of its
// own: the step's sentence says it once (CreationStep.how).
const hinted = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll('[data-hint]')].map(e => e.getAttribute('data-option') ?? e.tagName));
const tap = async (page: Page, n: number) => {
  const box = (await page.locator('.composed-rows [data-option]').nth(n).boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
};
const at = (page: Page) => page.getAttribute('.creation', 'data-page');

describe.skipIf(!process.env.KYRIE_BROWSER)('a held row, by the mouse and the keys', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-hold-hint-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('is read at a short click or Enter, taken by Enter held; a row not held goes on at a click', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, pointer: true, query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.mouse.move(8, 792);
    // How one presents, asked first (the steps in the order of their weight: d39fec89d), is not held: a short click
    // goes on.
    expect(await at(page)).toBe('presenting');
    await tap(page, 0);
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'presenting',
      null, { timeout: 4000 });
    // The next step is held: a short click reads a row and stays, its page opened.
    const held = await at(page);
    await page.waitForTimeout(400);
    await tap(page, 0);
    await page.waitForSelector('.creation-book', { timeout: 4000 });
    expect(await at(page)).toBe(held);
    const row = '.composed-rows [data-option]:not([data-option="more"]) >> nth=1';
    await page.locator(row).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    expect(await at(page)).toBe(held);
    await page.locator(row).focus();
    await page.keyboard.down('Enter'); await page.waitForTimeout(900); await page.keyboard.up('Enter');
    await page.waitForFunction(h => document.querySelector('.creation')?.getAttribute('data-page') !== h,
      held, { timeout: 4000 });
    expect(await hinted(page)).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
