/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// Two steps of the making at a laptop's height (the owner's window, 1366×650), as on a desk and a phone, each box
// measured. The calling's page an open book across the page (the owner, 29 November: "much more detail from the
// encyclopedia about the class. Let's make this page wonderful if we can"): on a wide screen both its leaves whole
// above the fold and above the rail's marks, nothing in them scrolled out of sight, the row that takes it in the
// window; its nine figures large (the plate half the leaf's height or more, each figure 60 px or more); its paper the
// folio's dusk parchment and its ink; on a phone one leaf that scrolls, its figures first. And the sign's step (the
// lead's play of 29 November at 1366×650: its rows and its entry had run past the window, the row that takes cut at the
// foot, Set out now drawn under the gifts' words, All twelve over the sign's name in the sky, and Enter on a held sign
// only read it): every row, the row that takes, the note on how and Set out now inside the window, none under another;
// All twelve clear of the sign's name; and the keys' Enter, pressed again on the sign it has read, takes it.
type Box = { top: number; bottom: number; left: number; right: number };
const box = (page: Page, sel: string) => page.evaluate(s => {
  const r = document.querySelector(s)?.getBoundingClientRect();
  return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : undefined;
}, sel);
const apart = (a: Box, b: Box) => a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5 || a.right <= b.left + 0.5
  || b.right <= a.left + 0.5;
const at = (page: Page) => page.getAttribute('.creation', 'data-page');
const onTo = async (page: Page, want: string) => {
  for (let i = 0; i < 8 && await at(page) !== want; i++) {
    const where = await at(page);
    await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not(:disabled) >> nth=0');
    await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
      { timeout: 8000 });
  }
  expect(await at(page)).toBe(want);
};

describe.skipIf(!process.env.KYRIE_BROWSER)('the calling\'s open book and the sign\'s step, at a laptop\'s height', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-calling-book-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  const open = async (width: number, height: number) => {
    const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=s0', reduced: true });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.mouse.move(1, 1);
    return { page, errors };
  };

  for (const [width, height] of [[1366, 650], [1536, 730], [1280, 800], [820, 1180]] as const) {
    it(`sets the sign's rows, the row that takes, how and Set out now in the window at ${width}×${height}`, async () => {
      const { page, errors } = await open(width, height);
      await onTo(page, 'sign');
      await page.click('.composed-rows [data-option] >> nth=4');
      await page.waitForSelector('.take-row');
      await page.waitForTimeout(700);
      const rail = (await box(page, '[data-action="back"]'))!, setOut = (await box(page, '[data-action="start"]'))!;
      const rows = await page.evaluate(() => [...document.querySelectorAll('.composed-rows .choice-row, .composed-how')]
        .map(e => e.getBoundingClientRect())
        .map(r => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right })));
      expect(rows.length).toBeGreaterThanOrEqual(14);
      for (const r of rows) {
        expect([r.bottom <= Math.min(height, rail.top) + 0.5, apart(r, setOut)]).toEqual([true, true]);
      }
      // All twelve, where the sky stands behind the page (a wide screen); on an upright one the sky is a window of its
      // own over the twelve, its sentence under it, never over its lines.
      const all = await box(page, '.sky-out'), name = await box(page, '.obs-sign.lit .obs-name');
      if (width > height) { expect(!!all && !!name && apart(all, name) && all.bottom <= height).toBe(true); } else {
        const sky = (await box(page, '.sky-window'))!, said = (await box(page, '.composed .consider'))!;
        expect([apart(sky, said), sky.top >= ((await box(page, '.composed .ask'))!.bottom - 0.5)]).toEqual([true, true]);
      }
      // The keys: Enter reads the row it is on; Enter again takes it.
      await page.locator('.composed-rows [data-option] >> nth=2').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      expect(await at(page)).toBe('sign');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'sign', null,
        { timeout: 4000 });
      expect(errors).toEqual([]);
      await page.close();
    }, 200000);
  }

  for (const [width, height] of [[1366, 650], [1280, 800]] as const) {
    it(`sets each calling's page as an open book above the fold at ${width}×${height}, its figures large, on the folio's paper`, async () => {
      const { page, errors } = await open(width, height);
      await onTo(page, 'calling');
      const rail = (await box(page, '[data-action="back"]'))!;
      for (const id of ['warrior', 'mage', 'thief', 'monk', 'ranger', 'mystic']) {
        await page.click(`[data-option="${id}"]`);
        await page.waitForSelector(`.calling-spread[data-entry="${id}"]`);
        await page.waitForTimeout(150);
        const m = await page.evaluate(() => {
          const spread = document.querySelector('.calling-spread')!, paper = getComputedStyle(spread.querySelector('.spread-paper')!);
          const leaves = [...spread.querySelectorAll<HTMLElement>('.spread-leaf')];
          const plate = spread.querySelector('.calling-plate')!.getBoundingClientRect();
          const take = spread.querySelector('.take-row')!.getBoundingClientRect();
          return { bottom: spread.getBoundingClientRect().bottom,
            hidden: leaves.map(l => l.scrollHeight - l.clientHeight),
            leaf: leaves[0]!.getBoundingClientRect().height, plate: plate.height, take: take.bottom,
            paper: paper.backgroundColor, ink: paper.color,
            figures: document.querySelector('.composed-figures')!.getBoundingClientRect().bottom,
            top: spread.getBoundingClientRect().top };
        });
        expect([id, m.bottom <= Math.min(height, rail.top), m.hidden.every(h => h <= 1), m.take <= m.bottom])
          .toEqual([id, true, true, true]);
        expect([id, m.top >= m.figures - 0.5, m.plate >= m.leaf * 0.5, m.plate / 3 >= 60])
          .toEqual([id, true, true, true]);
        expect([m.paper, m.ink]).toEqual(['rgb(174, 156, 124)', 'rgb(18, 12, 8)']);
      }
      expect(errors).toEqual([]);
      await page.close();
    }, 200000);
  }

  it('sets each of the sign\'s rows, the row that takes and how, brought into view, above Set out now on a phone', async () => {
    const { page, errors } = await open(390, 844);
    await onTo(page, 'sign');
    await page.click('.composed-rows [data-option] >> nth=4');
    await page.waitForSelector('.take-row');
    await page.mouse.move(1, 1);
    const rail = (await box(page, '[data-action="back"]'))!;
    const n = await page.locator('.composed-rows .choice-row, .composed-how').count();
    for (let i = 0; i < n; i++) {
      const r = await page.locator('.composed-rows .choice-row, .composed-how').nth(i).evaluate(e => {
        e.scrollIntoView({ block: 'nearest' });
        const b = e.getBoundingClientRect();
        return { top: b.top, bottom: b.bottom };
      });
      expect([i, r.top >= -2 && r.bottom <= rail.top + 0.5]).toEqual([i, true]);
    }
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);

  it('sets the calling\'s page on a phone as one leaf that scrolls, its figures first', async () => {
    const { page, errors } = await open(390, 844);
    await onTo(page, 'calling');
    const m = await page.evaluate(() => {
      const paper = document.querySelector<HTMLElement>('.calling-spread .spread-paper')!;
      const top = (s: string) => document.querySelector(`.calling-spread ${s}`)!.getBoundingClientRect().top;
      return { scrolls: paper.scrollHeight > paper.clientHeight && getComputedStyle(paper).overflowY === 'auto',
        first: top('.calling-plate') < top('.calling-name'), wide: paper.getBoundingClientRect().width };
    });
    expect([m.scrolls, m.first, m.wide <= 390]).toEqual([true, true, true]);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
