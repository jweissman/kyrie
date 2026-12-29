/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// A press's words have a place of their own, and nothing moves under the hand (OR-7183; the owner, 2 December: "a more
// precise and satisfying rhythm of interaction", from attention to commitment, feedback and the next possibilities).
// Read frame by frame from the press to the answer, at a desk's size:
// - painted, a1's first page: the act's words stand in the telling's place, held at its height; every row stands
//   where it stood and nothing told is cut by the column's foot (the words had been set over the telling and pushed
//   the first goal's paragraph under the rows);
// - the Spectrum's first scene: the act's words stand in the lines' place; the box of words and every row stand where
//   they stood (set after the lines, the box had grown a line and the rows had moved a line under the hand);
// - the next screen's rows in their places from its first frame;
// - the talk's first page: the speaker's name in the window (the first line had been scrolled to the window's top as
//   if it were what was said, and "The boy" stood cut at the top).
interface Seen { busy: boolean; rows: string[]; box: string; cut: string[] }
class Rhythm {
  // Every frame from now, for ms at most: whether the page is answering, the rows' boxes, the box of words', and what
  // is told but cut by the foot of its column.
  static frames(page: Page, rows: string, ms: number) {
    return page.evaluate(([sel, long]) => new Promise<Seen[]>(done => {
      const out: Seen[] = [], t0 = performance.now();
      const at = (e: Element) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`; };
      const read = (t: number) => {
        const col = document.querySelector('[data-region="told"]'), foot = col?.getBoundingClientRect().bottom ?? 0;
        const cut = col ? [...col.querySelectorAll('p')].filter(p => {
          const r = p.getBoundingClientRect();
          return r.height > 0 && r.top < foot - 1 && r.bottom > foot + 1;
        }).map(p => (p.textContent ?? '').slice(0, 40)) : [];
        const box = document.querySelector('[data-region="box"]');
        out.push({ busy: !!document.querySelector('.stage[aria-busy], .zx[aria-busy]'),
          rows: [...document.querySelectorAll(sel as string)].map(at), box: box ? at(box) : '', cut });
        // On until the answer has come and stood a while (or a long while has passed): a slow answer had left no
        // frame after it to read.
        const busyAt = out.map(f => f.busy).lastIndexOf(true), settled = busyAt >= 0 && out.length - busyAt > 40;
        if (t - t0 < (long as number) && !settled) { requestAnimationFrame(read); } else { done(out); }
      };
      requestAnimationFrame(read);
    }), [rows, ms] as const);
  }
  // The rows as each frame after the answer drew them, each layout once: one, where the next rows arrive in their
  // places at once.
  static arrived(frames: Seen[]): string[] {
    const last = frames.map(f => f.busy).lastIndexOf(true);
    return [...new Set(frames.slice(last + 1).map(f => f.rows.join(' ')))];
  }
  // A row pressed under a still hand, and the frames read through its answer.
  static async press(page: Page, rows: string, n = 0) {
    const row = page.locator(rows).nth(n), box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await page.waitForTimeout(300);
    const watched = Rhythm.frames(page, rows, 8000);
    await page.mouse.down(); await page.mouse.up();
    return watched;
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a press\'s words in their own place', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-press-place-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });

  it('painted: the telling held, nothing cut, no row moved; the talk opens with its speaker\'s name in view', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=a1&origin=lost' });
    // A scripted life (MonoBrowser.scripted): a1's default life made at creation meets what is drawn by who it is
    // (Origins.meeting), and since names-1219 the boy it had talked to was not there (OR-8773). Its first row sets out
    // to the green (HeldWay, DR-510), where somebody who might come along stands.
    await MonoBrowser.scripted(page, 'a1', 'kin');
    await page.waitForTimeout(1200);
    const rows = '.glance [data-menu] .choice-row';
    const frames = await Rhythm.press(page, rows), before = frames[0]!, busy = frames.filter(f => f.busy);
    expect(busy.length).toBeGreaterThan(0);
    expect(busy.filter(f => f.rows.join(' ') !== before.rows.join(' ')).map(f => f.rows.join(' '))).toEqual([]);
    expect([...new Set(busy.flatMap(f => f.cut))]).toEqual([]);
    expect(Rhythm.arrived(frames).length).toBe(1);
    // The talk, held for, and its first page read as it settles.
    await page.waitForSelector('[data-mode="explore"]:not([aria-busy])');
    await page.waitForTimeout(600);
    const talk = page.locator('.choice-row[data-choice$="_hand#talk"]').first();
    const t = (await talk.boundingBox())!;
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 3 });
    await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up();
    await page.waitForSelector('.talk header.speaker h1', { timeout: 60000 });
    await page.waitForTimeout(900);
    const name = await page.evaluate(() => {
      const r = document.querySelector('.talk header.speaker h1')!.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), inside: r.top >= 0 && r.bottom <= innerHeight };
    });
    expect(name.inside).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);

  it('the Spectrum: the lines\' place held, the box and every row where they stood', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=a1&origin=lost&render=spectrum' });
    await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
    // The life begun as quickly as the pages allow (New Game, then each page's way on), to the first scene.
    for (let i = 0; i < 24 && await page.locator('.zx').first().getAttribute('data-template') !== 'scene'; i++) {
      const on = page.locator('.zx :is(.zx-row, .zx-mark)', { hasText: /New Game|Set out now/i }).first();
      if (await on.count()) { await on.click(); } else if (await page.locator('.zx-row').count()) {
        await page.locator('.zx-row').first().click();
      }
      await page.waitForTimeout(1200);
    }
    await page.waitForSelector('.zx[data-template="scene"]:not([aria-busy]) .zx-row', { timeout: 60000 });
    await page.waitForTimeout(800);
    const frames = await Rhythm.press(page, '.zx-row'), before = frames[0]!, busy = frames.filter(f => f.busy);
    expect(busy.length).toBeGreaterThan(0);
    expect(busy.filter(f => f.box !== before.box || f.rows.join(' ') !== before.rows.join(' '))
      .map(f => `${f.box} | ${f.rows.join(' ')}`)).toEqual([]);
    // The next screen's rows where they stay from its first frame (the box had stood a frame on the last screen's
    // height, its rows a line off).
    expect(Rhythm.arrived(frames)).toHaveLength(1);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
