/// <reference lib="dom" />
// The Spectrum, played (OR-2222; the owner, 29 November: "even a rough version of the zx spectrum client up and
// playable? Ideally just a rendering option in the main kyrie player"): the first minutes of a new life in the
// Spectrum's dress, from the title through the opening to the stair under the fallen stones, the first dungeon's way
// in (no stock opening drawn: every new life in the reference game now begins in the oubliette, the owner, 6 December;
// a fresh country each life, its first place the road in or a store, the walk finding the stones from either,
// OR-8672), at a desk's size by the keys (the dress chosen in Options, as a player chooses it) and at a phone's by
// touch (the dress asked by the address, ?render=spectrum). At every step the page is one of the Spectrum's templates
// and nothing of the painted page's; each painting is filtered (the canvas drawn, its time kept); nothing throws. The
// walk follows what a player would: the way that reads as the barrow's, else a way not yet taken (ZxWalk). The page
// is opened from files, as every browser spec opens it, so Chromium is let read them as one origin (the canvas's
// pixels), but once, as a player opening it from disk does, with no flag (OR-2417). Opt in with KYRIE_BROWSER=1.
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
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?opening&origin=kin&stock=none' });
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
      { site, query: '?render=spectrum&opening&origin=kin&stock=none', pointer: true });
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
  // Opened from its files with no flag (OR-2417: a player opening out/site from disk), Chromium counts every
  // painting another origin and the canvas may not read its pixels: the painting is drawn in black and white all the
  // same (ZxUnread), every pixel of the screen's canvas the ink or the paper, never as painted (the row had said the
  // fallback stood at 256×192; it stood at the screen's size, as painted, and stands there now filtered). The first
  // scene's moment (a clear day in a town) is one of the machine's inks on its paper.
  it('draws the first scene\'s painting in black and white when opened from its files with no flag', async () => {
    const plain = await MonoBrowser.launch([]);
    try {
      const { page, errors } = await MonoBrowser.page(plain, { width: 1280, height: 800 },
        { site, query: '?render=spectrum&opening&origin=kin&stock=none' });
      const walk = new ZxWalk(page, false);
      await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
      await walk.take(1);
      await page.waitForSelector('.zx [data-row="set-out-now"]');
      await walk.take(2);
      await walk.opening();
      await page.waitForSelector('.zx-canvas[data-drawn]', { timeout: 60000 });
      // The canvas alone: the boxes standing on it put out of sight.
      await page.addStyleTag({ content: '.zx > :not(.zx-canvas) { visibility: hidden !important; }' });
      const shot = (await page.locator('.zx-canvas').screenshot()).toString('base64');
      // Read back where nothing is another origin: the picture as a data address on a blank page.
      const reader = await plain.newPage();
      const colours = await reader.evaluate(async png => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data, seen = new Set<string>();
        for (let i = 0; i < d.length; i += 4) { seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); }
        return [...seen];
      }, shot);
      // The paper and one ink of the machine's: the terrain's (the owner, 1 December: the Spectrum's ink by the
      // country's terrain, so a town on the grass is drawn in green; a fresh country each life, OR-8672).
      expect(colours.length).toBe(2);
      expect(colours).toContain('0,0,0');
      expect(colours.every(c => /^(0|215),(0|215),(0|215)$/.test(c))).toBe(true);
      expect(errors).toEqual([]);
      await reader.close();
      await page.close();
    } finally { await plain.close(); }
  }, 300000);
  // Hovering never moves a row (the owner, 29 November, P0: a row's words shown on hover had grown the page under it,
  // moved the row from under the pointer, ended the hover, put it back, and flickered for ever, so it could not be
  // pressed: OR-2550). Each row of each page of the first minutes hovered in turn, every row's box the same after.
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`moves no row when one is hovered, from the title to the barrow's stair, at ${size.width} by ${size.height}`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '?render=spectrum&opening&origin=kin&stock=none' });
      const walk = new ZxWalk(page, false), moved: string[] = [];
      const look = async (where: string) => { moved.push(...(await walk.steady()).map(r => `${where}: ${r}`)); };
      await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
      await look('title');
      await walk.take(1);
      await page.waitForSelector('.zx [data-row="set-out-now"]');
      await look('begin');
      await walk.take(1);
      await page.waitForSelector('.zx-head:has-text("Step 1 of")', { timeout: 120000 });
      await look('creation');
      await page.locator('.zx [data-row="set-out-now"]').click();
      await walk.opening(async i => { await look(`opening ${i}`); });
      await walk.toTheStair(async i => { await look(`play ${i}`); });
      expect(moved).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 400000);
  }
  // The painted page, the same check: its title, how a new game begins and the first scene.
  it('moves nothing on the painted page when a control is hovered, at 1280 by 800', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?opening&origin=kin&stock=none' });
    const walk = new ZxWalk(page, false), moved: string[] = [], buttons = '#page button:visible, .shell button:visible';
    const look = async (where: string) => { moved.push(...(await walk.steady(buttons)).map(r => `${where}: ${r}`)); };
    await page.waitForSelector('[data-action="options"]', { timeout: 120000 });
    await look('title');
    await page.click('[data-action="begin"]');
    await page.waitForSelector('[data-action="set-out-now"]');
    await page.waitForTimeout(800);
    await look('begin');
    await page.click('[data-action="set-out-now"]');
    await page.waitForSelector('[data-mode="prologue"]', { timeout: 120000 });
    for (let i = 0; i < 12 && !await page.locator('[data-mode="explore"]').count(); i++) {
      await page.waitForTimeout(2600);
      await page.keyboard.press(await page.locator('[data-action="answer"]').count() ? '1' : 'Enter');
    }
    await page.waitForSelector('[data-mode="explore"]', { timeout: 30000 });
    await page.waitForTimeout(2500);
    await look('the first scene');
    expect(moved).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
