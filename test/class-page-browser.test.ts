/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// The class page as an instrument (the owner's play, 2 December: "Hovering over a class triggers an encyclopedia entry
// which effectively replaces much of the left-hand side of the screen with parchment. This creates a severe visual
// discontinuity … The class selection interface is cut off at the side of the screen and is insufficiently well
// ordered"; OR-7190, OR-7191). On the reference country's making, at the calling: the wheel of the owner's emblems and
// the encyclopedia's note lie within the window at a desk's, a short laptop's and a phone's size, the emblems round
// the wheel in the rows' order; the page is one material, the folio's paper, with no dark ground beside it (and the
// step before, the dark, with no paper on it); the note holds through the pointer leaving, the wheel's turn and the
// window resized, and follows attention alone; and an emblem held and its row held send the engine the same command.
// Opt in with KYRIE_BROWSER=1.
class ClassPage {
  // Every request the page sends its engine, kept on the window as it goes (the worker's postMessage, wrapped before
  // the page's own script runs).
  static readonly listen = `(() => { const send = Worker.prototype.postMessage; window.__sent = [];
    Worker.prototype.postMessage = function (m, ...rest) { try { window.__sent.push(JSON.stringify(m.request)); } catch (e) {}
      return send.call(this, m, ...rest); }; })();`;
  static async open(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, site: string, width: number,
    height: number) {
    const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=s0' });
    await page.addInitScript(ClassPage.listen);
    await page.reload();
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    return { page, errors };
  }
  static at(page: Page) { return page.getAttribute('.creation', 'data-page'); }
  // Past the standing by the hero's card, the first after the commoner's: a commoner takes no heroic calling and is
  // asked none (OR-8850).
  static async to(page: Page, step: string) {
    for (let n = 0; n < 8 && await ClassPage.at(page) !== step; n++) {
      const was = await ClassPage.at(page);
      await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, was,
        { timeout: 8000 });
    }
    expect(await ClassPage.at(page)).toBe(step);
    await page.waitForTimeout(1200);
  }
  // Where the parts stand: the wheel, its emblems as drawn (each one's box, its transform applied), the note, the rows'
  // order and the emblems' order.
  static parts(page: Page) {
    return page.evaluate(() => {
      const box = (e: Element | null) => { const r = e?.getBoundingClientRect();
        return r ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : undefined; };
      return { view: { w: innerWidth, h: innerHeight }, wheel: box(document.querySelector('.calling-wheel')),
        note: box(document.querySelector('.calling-note')),
        emblems: [...document.querySelectorAll('.wheel-emblem img')].map(box),
        rows: [...document.querySelectorAll('.composed-list [data-option]')].map(e => e.getAttribute('data-option')),
        order: [...document.querySelectorAll('.wheel-emblem')].map(e => e.getAttribute('data-emblem')),
        rowBoxes: [...document.querySelectorAll('.composed-list [data-option]')].map(box) };
    });
  }
  static inside(view: { w: number; h: number }, b?: { l: number; t: number; r: number; b: number }) {
    expect(b).toBeDefined();
    expect(b!.l).toBeGreaterThanOrEqual(-0.5); expect(b!.t).toBeGreaterThanOrEqual(-0.5);
    expect(b!.r).toBeLessThanOrEqual(view.w + 0.5); expect(b!.b).toBeLessThanOrEqual(view.h + 0.5);
  }
  // The page's materials, read from its pixels: how much of the window is the dark (a ground under a sixth of full
  // light) and how much the paper (a warm ground over a third of it), each a share of the window.
  static async materials(page: Page): Promise<{ dark: number; paper: number }> {
    const png = (await page.screenshot()).toString('base64');
    const reader = await page.context().browser()!.newPage();
    const read = await reader.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      let dark = 0, paper = 0, n = 0;
      for (let i = 0; i < px.length; i += 4 * 7) {
        const [r, gr, b] = [px[i]! / 255, px[i + 1]! / 255, px[i + 2]! / 255];
        const l = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
        n++;
        if (l < 0.16) { dark++; } else if (l > 0.33 && r - b > 0.06) { paper++; }
      }
      return { dark: dark / n, paper: paper / n };
    }, `data:image/png;base64,${png}`);
    await reader.close();
    return read;
  }
  // The page is one material: never a large region of the paper on the dark, nor of the dark on the paper.
  static coherent(m: { dark: number; paper: number }) {
    expect(Math.min(m.dark, m.paper)).toBeLessThan(0.08);
  }
  static note(page: Page) { return page.getAttribute('.calling-note', 'data-note'); }
  static facing(page: Page) { return page.getAttribute('.calling-wheel', 'data-facing'); }
}

// Read in a browser only (KYRIE_BROWSER): each case says nothing where there is none, as fight-fit's does (a describe
// skipped by skipIf hides its name from the feature files' proofs).
const asked = !!process.env.KYRIE_BROWSER;
describe('the class page as an instrument', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-classes-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { if (asked) { await browser?.close(); await rm(site, { recursive: true, force: true }); } });

  for (const [w, h] of [[1280, 800], [1366, 650], [390, 844]] as const) {
    it(`at ${w}×${h}: the wheel and the note within the window, in the rows' order, on one material`, async () => {
      if (!asked) { return; }
      const { page, errors } = await ClassPage.open(browser, site, w, h);
      await ClassPage.to(page, 'standing');
      // The step before is the dark, with no paper on it.
      ClassPage.coherent(await ClassPage.materials(page));
      await ClassPage.to(page, 'calling');
      // One material as it comes, and with a calling read at a press (where the parchment had been laid on the dark).
      ClassPage.coherent(await ClassPage.materials(page));
      await page.locator('[data-option="mage"]').first().click();
      await page.waitForTimeout(1200);
      const read = await ClassPage.materials(page);
      ClassPage.coherent(read);
      // On the dark glass, the note too (the owner, 6 December: Westernesse dark glass throughout, parchment a trap
      // against it); the parchment this had held was withdrawn by that ruling.
      expect(read.dark).toBeGreaterThan(0.5);
      const p = await ClassPage.parts(page);
      ClassPage.inside(p.view, p.wheel);
      ClassPage.inside(p.view, p.note);
      for (const e of p.emblems) { ClassPage.inside(p.view, e); }
      for (const r of p.rowBoxes) { ClassPage.inside(p.view, r); }
      // Every calling offered (the country's five), in the engine's order, round the wheel as in the rows; the note no
      // thinner than a few lines.
      expect(p.order.length).toBeGreaterThanOrEqual(5);
      expect(p.order).toEqual(p.rows);
      expect(p.note!.h).toBeGreaterThan(90);
      expect(errors).toEqual([]);
      await page.close();
    }, 200000);
  }

  it('holds the note through the pointer leaving, the turn ending and the window resized; follows attention', async () => {
    if (!asked) { return; }
    const { page, errors } = await ClassPage.open(browser, site, 1280, 800);
    await ClassPage.to(page, 'calling');
    await page.mouse.move(4, 4);
    // A row the hand rests on: its note, and the wheel turned to it.
    await page.locator('.composed-list [data-option="ranger"]').hover();
    await page.waitForTimeout(1400);
    expect([await ClassPage.note(page), await ClassPage.facing(page)]).toEqual(['ranger', 'ranger']);
    // The hand gone to the empty paper; the turn long ended; the window resized (the rows laid out again).
    await page.mouse.move(300, 760, { steps: 4 });
    await page.waitForTimeout(1200);
    expect(await ClassPage.note(page)).toBe('ranger');
    await page.setViewportSize({ width: 1180, height: 760 });
    await page.waitForTimeout(600);
    expect([await ClassPage.note(page), await ClassPage.facing(page)]).toEqual(['ranger', 'ranger']);
    // The hand on another emblem, passing over a row on its way: the note follows it, the wheel stays where it was (it
    // is not turned under the hand, nor to a row passed over).
    const monk = (await page.locator('[data-emblem="monk"]').boundingBox())!;
    const warrior = (await page.locator('.composed-list [data-option="warrior"]').boundingBox())!;
    await page.mouse.move(warrior.x + 20, warrior.y + 10, { steps: 2 });
    await page.mouse.move(monk.x + monk.width / 2, monk.y + monk.height / 2, { steps: 4 });
    await page.waitForTimeout(600);
    expect([await ClassPage.note(page), await ClassPage.facing(page)]).toEqual(['monk', 'ranger']);
    // Only one row lit: the emblem's.
    expect(await page.locator('.composed-list [data-considered]').evaluateAll(es => es.map(e => e.getAttribute('data-option'))))
      .toEqual(['monk']);
    // And off it again, nothing changes.
    await page.mouse.move(300, 740, { steps: 3 });
    await page.waitForTimeout(1200);
    expect([await ClassPage.note(page), await ClassPage.facing(page)]).toEqual(['monk', 'ranger']);
    // A press on it reads it: the wheel turned to it.
    await page.mouse.move(monk.x + monk.width / 2, monk.y + monk.height / 2, { steps: 2 });
    await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up();
    await page.waitForTimeout(1400);
    expect([await ClassPage.note(page), await ClassPage.facing(page), await ClassPage.at(page)])
      .toEqual(['monk', 'monk', 'calling']);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);

  it('sends the same command for a calling held on the wheel as held on its row', async () => {
    if (!asked) { return; }
    const { page, errors } = await ClassPage.open(browser, site, 1280, 800);
    await ClassPage.to(page, 'calling');
    const sent = () => page.evaluate(() => (window as unknown as { __sent: string[] }).__sent
      .filter(s => s.includes('"calling"')));
    // Held on its emblem: the hand over it, down past the hold's time.
    const emblem = page.locator('[data-emblem="ranger"]');
    const b = (await emblem.boundingBox())!, ms = await MonoDriver.holds(emblem);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
    await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up();
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'calling', null,
      { timeout: 8000 });
    const byWheel = await sent();
    expect(byWheel).toEqual([JSON.stringify({ kind: 'creation', step: 'calling', value: 'ranger' })]);
    // Back to the calling, and held on its row.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') === 'calling', null,
      { timeout: 8000 });
    await page.waitForTimeout(600);
    await MonoDriver.enter(page, '.composed-list [data-option="ranger"]');
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'calling', null,
      { timeout: 8000 });
    const all = await sent();
    expect(all.slice(byWheel.length)).toEqual(byWheel);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
