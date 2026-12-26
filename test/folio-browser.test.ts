/// <reference lib="dom" />
// The character's sheet as a folio (OR-307, the owner's playtests of 23-24 November: "simplified, as a folio … the
// character, their abilities, values, condition and equipment plainly, without the little squares, unexplained signs
// and repeated modifiers; the attributes as values; calculations on demand"): the qualities by their names and scores
// alone; no emblem beside the line. What a value adds, on demand, is OR-386. Since then on the dark glass, as the
// backstage is throughout (the owner, 6 December: parchment a trap against it), and each skill with its check ("Lore
// +4", doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), OR-6304; OR-8672). At a desk's size
// and a phone's. Opt in with
// KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SheetPages } from './support/sheet-pages';

describe.skipIf(!process.env.KYRIE_BROWSER)('the character as a folio', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-folio-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`is a plain sheet on the glass at ${size.width}×${size.height}`, async () => {
      const { page, driver: d, errors } = await MonoBrowser.page(browser, size, { site, query: '?campaign=low-water' });
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      await d.mode('c');
      const ink = await page.locator('.character .who').evaluate(e =>
        getComputedStyle(e).color.match(/\d+/g)!.map(Number).slice(0, 3));
      // The ink of the profile it opens on; the figures on its page of abilities and qualities (DR-440).
      expect(ink.reduce((a, x) => a + x, 0) / 3).toBeGreaterThan(160);
      await SheetPages.open(d, 'read');
      await page.waitForSelector('.character .values');
      const sheet = await page.evaluate(() => {
        // The paper is laid under the whole window by the frame (OR-5142: the backstage owns the viewport), the page
        // itself clear on it: its ground the first of it and what holds it that is painted.
        let ground = 'rgba(0, 0, 0, 0)';
        for (let e: Element | null = document.querySelector('.book-page'); e && /rgba\(0, 0, 0, 0\)|transparent/.test(ground);
          e = e.parentElement) { ground = getComputedStyle(e).backgroundColor; }
        const [r, g, b] = (ground.match(/\d+/g) ?? []).map(Number);
        const values = [...document.querySelectorAll('.character .values > div')].map(v => ({
          name: v.querySelector('dt')!.textContent!, word: v.querySelector('dd')!.textContent! }));
        // The dark glass under light ink (it had been a vellum, OR-7510, until the backstage was glass throughout).
        return { glass: (r! + g! + b!) / 3 < 60, values,
          boxes: document.querySelectorAll('.character .stat-row, .character .mod').length,
          signs: document.querySelectorAll('.character .line-of svg, .character .spell-glyph').length,
          skillSigns: [...document.querySelectorAll('.character .skill-line')].some(l => /[+−-]\d/.test(l.textContent ?? '')) };
      });
      expect([sheet.glass, sheet.boxes, sheet.signs, sheet.skillSigns]).toEqual([true, 0, 0, true]);
      expect(sheet.values.length).toBe(6);
      // Each by its short name over its modifier, its graded word under it (the chancery's ratings, 24a1f9d51), the
      // score never beside the word (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28),
      // reversing OR-7410 for the sheet).
      const plain = (v: { name: string; word: string }) => /^[A-Z]{3}$/.test(v.name)
        && /^[+−]\d+[a-z-]+$/i.test(v.word);
      expect(sheet.values.every(plain)).toBe(true);
      if (process.env.KYRIE_SHOTS) { await page.screenshot({ path: `${process.env.KYRIE_SHOTS}/folio-${size.width}.png` }); }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
