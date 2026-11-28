/// <reference lib="dom" />
// The Spectrum, played (OR-2222; the owner, 29 November: "even a rough version of the zx spectrum client up and
// playable? Ideally just a rendering option in the main kyrie player"): the first minutes of a new life in the
// Spectrum's dress, from the title through the opening to the stair under the fallen stones, the first dungeon's way
// in, at a desk's size by the keys (the dress chosen in Options, as a player chooses it) and at a phone's by touch (the
// dress asked by the address, ?render=spectrum). At every step the page is one of the Spectrum's templates and
// nothing of the painted page's; each painting is filtered (the canvas drawn, its time kept); nothing throws. The walk
// follows what a player would: the aim taken up, its gold, else the way that reads as the barrow's, else on. The page
// is opened from files, as every browser spec opens it, so Chromium is let read them as one origin (the canvas's
// pixels: OR-2417). Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { ZxWalk } from './support/zx-walk';

describe.skipIf(!process.env.KYRIE_BROWSER)('the Spectrum, played', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-spectrum-')); await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('is chosen in Options, and played by the keys from the title to the barrow\'s stair, at 1280 by 800', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?opening' });
    const walk = new ZxWalk(page, false);
    await page.waitForSelector('[data-action="options"]', { timeout: 120000 });
    await page.click('[data-action="options"]');
    await page.click('[data-action="option"][data-key="render"]');
    // The frame applies the engine's theme to the whole application: Options drawn again in the Spectrum's dress.
    await page.waitForSelector('.zx[data-template="page"] [data-row="option:render:painted"]');
    expect(await page.evaluate(() => document.documentElement.dataset.render)).toBe('spectrum');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.zx [data-row="begin"]');
    await walk.take(1);
    await page.waitForSelector('.zx [data-row="set-out-now"]');
    await walk.take(2);
    await walk.opening();
    const seen = await walk.toTheStair();
    expect(await walk.place()).toMatch(/stair/i);
    expect(seen.every(t => ['scene', 'talk', 'page', 'book', 'fight'].includes(t))).toBe(true);
    expect(await page.locator('.shell').count()).toBe(0);
    const timings = await walk.filtered();
    expect(timings.length).toBeGreaterThan(2);
    // Every painting drawn on its canvas (the stair is dark: none there).
    expect(await page.locator('.zx-canvas:not([data-drawn])').count()).toBe(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
  it('is asked by the address, and played by touch to the barrow\'s stair, at 390 by 844', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, query: '?render=spectrum&opening', pointer: true });
    const walk = new ZxWalk(page, true);
    await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
    await walk.take(1);
    await page.waitForSelector('.zx [data-row="set-out-now"]');
    await walk.take(2);
    await walk.opening();
    await walk.toTheStair();
    expect(await walk.place()).toMatch(/stair/i);
    // Nothing runs off the side of a phone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await walk.filtered()).length).toBeGreaterThan(2);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
