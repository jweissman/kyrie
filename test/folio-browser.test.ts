/// <reference lib="dom" />
// The character's sheet as a folio (OR-307, the owner's playtests of 23-24 November: "simplified, as a folio … the
// character, their abilities, values, condition and equipment plainly, without the little squares, unexplained signs
// and repeated modifiers; the attributes as values; calculations on demand"): on the encyclopedia's parchment, the
// qualities by their names and scores alone; no emblem beside the line, no modifier beside a skill. What a value adds,
// on demand, is OR-386. At a desk's size and a phone's. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

describe.skipIf(!process.env.KYRIE_BROWSER)('the character as a folio', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-folio-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`is a plain sheet on parchment at ${size.width}×${size.height}`, async () => {
      const { page, driver: d, errors } = await MonoBrowser.page(browser, size, { site, query: '?campaign=low-water' });
      await page.waitForSelector('[data-action="start"]');
      await d.click('[data-action="start"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      await d.mode('c');
      await page.waitForSelector('.character .values');
      const sheet = await page.evaluate(() => {
        // The paper is laid under the whole window by the frame (OR-5142: the backstage owns the viewport), the page
        // itself clear on it: its ground the first of it and what holds it that is painted.
        let ground = 'rgba(0, 0, 0, 0)';
        for (let e: Element | null = document.querySelector('.book-page'); e && /rgba\(0, 0, 0, 0\)|transparent/.test(ground);
          e = e.parentElement) { ground = getComputedStyle(e).backgroundColor; }
        const [r, g, b] = (ground.match(/\d+/g) ?? []).map(Number);
        const ink = getComputedStyle(document.querySelector('.character .who')!).color.match(/\d+/g)!.map(Number);
        const values = [...document.querySelectorAll('.character .values > div')].map(v => ({
          name: v.querySelector('dt')!.textContent!, word: v.querySelector('dd')!.textContent! }));
        // A light paper still, though toned to an aged vellum (OR-1090: its mean channel 191, from 220; the external
        // design review of 1 December, 65e7636c6: one flat tone, #AE9C7C, its mean 151, under ink of 13; the night
        // vellum of 4 December, OR-7510: #978668, its mean 130).
        return { light: (r! + g! + b!) / 3 > 120, dark: ink.slice(0, 3).reduce((a, x) => a + x, 0) / 3 < 80, values,
          boxes: document.querySelectorAll('.character .stat-row, .character .mod').length,
          signs: document.querySelectorAll('.character .line-of svg, .character .spell-glyph').length,
          skillSigns: [...document.querySelectorAll('.character .skill-line')].some(l => /[+−-]\d/.test(l.textContent ?? '')) };
      });
      expect([sheet.light, sheet.dark, sheet.boxes, sheet.signs, sheet.skillSigns]).toEqual([true, true, 0, 0, false]);
      expect(sheet.values.length).toBe(6);
      // Each by its short name over its modifier, its graded word under it (the chancery's ratings, 24a1f9d51), the
      // score never beside the word (doc/design/character-page-2026-12-11.md, reversing OR-7410 for the sheet).
      const plain = (v: { name: string; word: string }) => /^[A-Z]{3}$/.test(v.name)
        && /^[+−]\d+[a-z-]+$/i.test(v.word);
      expect(sheet.values.every(plain)).toBe(true);
      if (process.env.KYRIE_SHOTS) { await page.screenshot({ path: `${process.env.KYRIE_SHOTS}/folio-${size.width}.png` }); }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
