/// <reference lib="dom" />
// Two contracts of the one frame, in both dresses, from the owner's play of 1 December, late:
// - Hovering never moves a row ("Hovering on different options should never change the position of menu action items
//   … we should try to forbid any reflow that does that"; OR-6600): how a new game begins, asked again over a game
//   kept here (its sentences then the longest: "Your saved game is replaced as this life sets out.") and the first
//   step of a life made, each row hovered in turn at 1280 by 800 and 390 by 844, every row's box the same
//   to the pixel after. On the painted page the sentence under the rows had grown with the row under the hand
//   (min-height 3em) and the column, centred, lifted every row 12 to 24 px.
// - The words come before the rows ("Still seeing options show up before the narration (first page in the game)";
//   OR-6601): on each page of the opening, the first frame a row is seen in is no earlier than the first its words are
//   seen in; and the place gone on to from it is told, never empty (OR-6602). On the painted page the way on's late
//   arrival (stage.css) had been outweighed by the rows' own rule (row.css), and it stood half a second before the
//   words rose.
// The cheap rung under the first is test/small/hover-holds-layout. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { ZxWalk } from './support/zx-walk';

type Dress = 'painted' | 'spectrum';
class Holds {
  static readonly sizes = [{ width: 1280, height: 800 }, { width: 390, height: 844 }];
  static row(dress: Dress, id: string): string {
    return dress === 'spectrum' ? `.zx [data-row="${id}"]` : `[data-slot="menu"] [data-action="${id}"]`;
  }
  static rows(dress: Dress): string {
    return dress === 'spectrum' ? '.zx-row' : '#page [data-slot="menu"] button:visible';
  }
  // Each row hovered at each size: what moved, by page, size and row.
  static async still(page: Page, dress: Dress, where: string): Promise<string[]> {
    const moved: string[] = [], walk = new ZxWalk(page, false);
    for (const size of Holds.sizes) {
      await page.setViewportSize(size);
      await page.waitForTimeout(500);
      moved.push(...(await walk.steady(Holds.rows(dress))).map(r => `${where} at ${size.width}: ${r}`));
    }
    await page.setViewportSize(Holds.sizes[0]!);
    return moved;
  }
  // From now on, each frame: the opening's words and its rows, seen (laid out, visible, not faded out); for each page
  // of its words, the first frame a row was seen in before the first its words were.
  static watch(page: Page): Promise<void> {
    return page.evaluate(() => {
      const w = window as unknown as { early: string[] }, first = new Map<string, { words?: number; row?: number }>();
      w.early = [];
      const seen = (e: Element) => {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) { return false; }
        for (let n: Element | null = e; n; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) { return false; }
        }
        return true;
      };
      const tick = () => {
        const opening = document.querySelector('.prologue-page, .zx[data-template="page"]');
        const words = opening ? [...opening.querySelectorAll('.beat, .zx-text .zx-line')] : [];
        const key = words.map(e => e.textContent ?? '').join(' ').trim().slice(0, 80);
        if (key) {
          const at = first.get(key) ?? {}, now = performance.now();
          if (at.words === undefined && words.some(seen)) { at.words = now; }
          if (at.row === undefined && [...opening!.querySelectorAll('.go-on, .choice-row, .zx-row')].some(seen)) {
            at.row = now;
            if (at.words === undefined) { w.early.push(key); }
          }
          first.set(key, at);
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }
  // The first place, gone on to from the opening: what its scene tells, as words.
  static async place(page: Page, dress: Dress): Promise<string> {
    const scene = dress === 'spectrum' ? '.zx[data-template="scene"]' : '[data-mode="explore"]';
    // Escape goes straight on from a page of the opening; where it cannot yet (the world still drawn, an answer owed),
    // the page's first row is taken, and Escape tried again.
    for (let i = 0; i < 20 && !await page.locator(scene).count(); i++) {
      await page.keyboard.press(i % 2 ? '1' : 'Escape');
      await page.waitForTimeout(2600);
    }
    await page.waitForSelector(scene, { timeout: 60000 });
    await page.waitForTimeout(2500);
    // The scene's own words: its narrative slot's, inside the scene drawn (never another page's left in the tree).
    const told = await page.locator(`${scene} [data-slot="narrative"]`).allInnerTexts();
    return told.join(' ').trim();
  }
  static early(page: Page): Promise<string[]> {
    return page.evaluate(() => (window as unknown as { early: string[] }).early);
  }
  // The opening's first pages read, each as its row comes (any answer to a meeting): three pages, or fewer where the
  // place comes first. Not on to the place: a country drawn at random may open on a page still mended elsewhere.
  static async opening(page: Page, dress: Dress) {
    const row = dress === 'spectrum' ? '.zx[data-template="page"] .zx-row' : '.prologue-page:not(.loading) .go-on, .prologue-page [data-action="answer"]';
    const scene = dress === 'spectrum' ? '.zx[data-template="scene"]' : '[data-mode="explore"]';
    for (let i = 0; i < 3 && !await page.locator(scene).count(); i++) {
      await page.waitForSelector(`${row}, ${scene}`, { timeout: 120000 });
      await page.waitForTimeout(2600);
      if (await page.locator(scene).count()) { return; }
      await page.keyboard.press(dress === 'spectrum' || await page.locator('[data-action="answer"]').count() ? '1' : 'Enter');
    }
    await page.waitForTimeout(2600);
  }
}

// Read in a browser only (KYRIE_BROWSER): each case says nothing where there is none.
const asked = !!process.env.KYRIE_BROWSER;
describe('the frame holds its rows, and says its words first', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-holds-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); if (site) { await rm(site, { recursive: true, force: true }); } });
  const walk = async (dress: Dress) => {
    if (!asked) { return; }
    const { page, errors } = await MonoBrowser.page(browser, Holds.sizes[0]!,
      { site, query: `?render=${dress}&opening` });
    const moved: string[] = [], row = (id: string) => Holds.row(dress, id);
    await page.waitForSelector(dress === 'spectrum' ? row('begin') : '[data-action="begin"]', { timeout: 120000 });
    await page.click(dress === 'spectrum' ? row('begin') : '[data-action="begin"]');
    await page.waitForSelector(row('set-out-now'));
    await Holds.watch(page);
    await page.click(row('set-out-now'));
    await Holds.opening(page, dress);
    const early = await Holds.early(page);
    // On into the place (by Escape, as a player goes on from any page of the opening): its scene told, never empty
    // (OR-6602).
    const said = await Holds.place(page, dress);
    // Again from the title, the game kept: New Game's question, then the first step of a life made.
    await page.reload();
    await page.waitForSelector(dress === 'spectrum' ? row('continue') : '[data-action="continue"]', { timeout: 120000 });
    await page.click(dress === 'spectrum' ? row('begin') : '[data-action="begin"]');
    await page.waitForSelector(row('set-out-now'));
    await page.waitForTimeout(800);
    moved.push(...await Holds.still(page, dress, 'how a new game begins'));
    await page.click(row('build'));
    await page.waitForSelector(dress === 'spectrum' ? '.zx-title:has-text("Step 1 of")' : '.composed [data-slot="menu"] button',
      { timeout: 120000 });
    await page.waitForTimeout(800);
    moved.push(...await Holds.still(page, dress, 'the first step of a life'));
    expect({ early, moved, told: said.length > 0 }).toEqual({ early: [], moved: [], told: true });
    expect(errors).toEqual([]);
    await page.close();
  };
  it("painted: the opening's words before its rows; no row moved by the hand on how a new game begins over a game kept, nor on a life's first step",
    () => walk('painted'), 400000);
  it("spectrum: the opening's words before its rows; no row moved by the hand on how a new game begins over a game kept, nor on a life's first step",
    () => walk('spectrum'), 400000);
});
