/// <reference lib="dom" />
// The Spectrum, played (OR-2222; the owner, 29 November: "even a rough version of the zx spectrum client up and
// playable? Ideally just a rendering option in the main kyrie player"): the first minutes of a new life in the
// Spectrum's dress, from the title through the opening to the stair under the fallen stones, the first dungeon's way
// in (no stock opening asked: a new life begins at its origin, OR-10895),
// at a desk's size by the keys (the dress chosen in Options, as a player chooses it) and at a phone's by touch (the
// dress asked by the address, ?render=spectrum). At every step the page is one of the Spectrum's templates and nothing
// of the painted page's; each painting is filtered (the canvas drawn, its time kept); nothing throws. The walk follows
// what a player would: the way that reads as the barrow's, else a way not yet taken (ZxWalk).
// In known countries, as the first hour walks them (ZxHour): the opening of a life set out at once in the reference
// country s0, named by the address as a tester's is, and the walk to the stair in s0's reference life set out as a spec
// scripts it (MonoBrowser.scripted), the life whose walk test/features/world/gold-to-the-deep proves headless. Play's
// own draw, a fresh country each life (OR-8672), had made the walk one of a different country every night: it ended
// at the head of a lane or on the old ride after its 32 steps, a painted opening came to a fight and never to the
// first scene, and the nightly was red one night in two (OR-7129, OR-7983). The page
// is opened from files, as every browser spec opens it, so Chromium is let read them as one origin (the canvas's
// pixels), but once, as a player opening it from disk does, with no flag (OR-2417). Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { ZxHour } from './support/zx-hour';
import { ZxWalk } from './support/zx-walk';

// The address of a life in the reference country (ZxHour.world), set out at once, its opening told.
const known = `?opening&origin=kin&stock=none&world=${ZxHour.world}`;
// Set out now: a row of the page that asks how a life begins, a mark at the console's edge as one is made (OR-8548).
const setOut = '.zx :is([data-row="set-out-now"], [data-action="set-out-now"])';
// The opening of a life in the known country, from creation's first page: Set out now taken, the opening read.
async function opened(page: Page, walk: ZxWalk) {
  await page.waitForSelector(setOut, { timeout: 120000 });
  await page.click(setOut);
  await walk.opening();
}
// The reference life (ZxHour.life), set out as a spec scripts it: where the walk to the stair begins.
async function reference(page: Page) {
  await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(ZxHour.life)})`);
  await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
}
// Where the walk stood, and elsewhere than the stair, the way it walked there.
const ZxWalkAt = { async stood(walk: ZxWalk) {
  const at = await walk.place();
  return /stair/i.test(at) ? at : `${at}, walked: ${walk.walked.join(' > ')}`;
} };
const at = (page: Page, query: string) => page.goto(`${page.url().split('?')[0]!}${query}`);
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
    await page.click('[data-action="options:settings"]');
    await page.click('[data-action="options:page"]');
    await page.click('[data-action="option"][data-key="render"]');
    // The frame applies the engine's theme to the whole application: Options drawn again in the Spectrum's dress.
    await page.waitForSelector('.zx[data-template="page"] [data-row="option:render:painted"]');
    expect(await page.evaluate(() => document.documentElement.dataset.render)).toBe('spectrum');
    await page.keyboard.press('Escape');
    for (const at of ['options:page', 'options:settings']) {
      await page.waitForSelector(`.zx [data-row="${at}"]`);
      await page.keyboard.press('Escape');
    }
    await page.waitForSelector('.zx [data-row="begin"]');
    await walk.take(1);
    await page.waitForSelector(setOut);
    // The life in the known country, the address naming no dress: the one chosen.
    await at(page, known);
    await opened(page, walk);
    expect(await page.evaluate(() => document.documentElement.dataset.render)).toBe('spectrum');
    await reference(page);
    const seen = await walk.toTheStair();
    expect(await ZxWalkAt.stood(walk)).toMatch(/stair/i);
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
      { site, query: `${known}&render=spectrum`, pointer: true });
    const walk = new ZxWalk(page, true);
    await opened(page, walk);
    await reference(page);
    await walk.toTheStair();
    expect(await ZxWalkAt.stood(walk)).toMatch(/stair/i);
    // Nor does a hint end in the middle of a name, more said before it (OR-12679).
    expect(walk.cut).toEqual([]);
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
        { site, query: `${known}&render=spectrum` });
      const walk = new ZxWalk(page, false);
      await opened(page, walk);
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
      // country's terrain, so a town on the grass is drawn in green).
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
      await page.waitForSelector(setOut);
      await look('begin');
      await at(page, `${known}&render=spectrum`);
      await page.waitForSelector('.zx-title:has-text("Step 1 of")', { timeout: 120000 });
      await look('creation');
      await page.locator(setOut).click();
      await walk.opening(async i => { await look(`opening ${i}`); });
      await reference(page);
      await walk.toTheStair(async i => { await look(`play ${i}`); });
      expect(moved).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 400000);
  }
  // The painted page, the same check: its title, how a new game begins and the first scene (the reference life's).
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
    // The first scene of the reference life (the opening's pages are the Spectrum's walk's, above).
    await MonoBrowser.scripted(page, ZxHour.world);
    await page.waitForTimeout(2500);
    await look('the first scene');
    expect(moved).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
