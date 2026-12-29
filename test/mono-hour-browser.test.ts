/// <reference lib="dom" />
// The painted page's first minutes, a census of its pages in mono's dress (the owner, 29 November, night: "Let's get
// the existing experiences as clean as possible"; test/support/mono-hour), at a desk's size and a phone's: from the
// title and New Game through the opening to the first scene and a score of turns on, every page drawn holds
// - never more than four rows in its menu, a page's turn and a store's wares apart (the owner: "I'm sometimes seeing
//   more than 4 options");
// - every row where it was when another is hovered (the Spectrum's lesson, OR-2557: the second look in its reserved
//   line under the rows, which never grows);
// - no number drawn on a row (OR-2555: the indicator its one mark, the keys unseen shortcuts);
// - at a place at rest, its words on solid ground, the painting whole behind them, no band or shade over it (OR-2556);
// - on a phone, the place's card where it was on the page before, but for the one time it is lifted (OR-12476);
// - the place-mark and its dash only where the company stands somewhere (the owner: a physical place's alone).
// Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoHour } from './support/mono-hour';

describe.skipIf(!process.env.KYRIE_BROWSER)('the painted page\'s first minutes, in mono\'s dress', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-mono-hour-')); await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  // And a laptop's windows (the owner, 29 November, at 1366 by 650 and 1536 by 730: a conversation's rows had stood
  // under the window's foot).
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 1366, height: 650 },
    { width: 1536, height: 730 }]) {
    it(`holds the four, moves nothing at a hover, numbers no row and keeps the words on solid ground, at ${size.width} by ${size.height}`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '?client=mono&opening&origin=kin' });
      const hour = new MonoHour(page);
      await hour.begin();
      await hour.play(18);
      const pages = hour.pages;
      if (process.env.KYRIE_MONO_CENSUS) {
        console.log(pages.map(p => `${p.at} [${p.mode}] ${p.four.length}: ${p.four.join(' | ')}${p.marks ? ' (marked)' : ''}`).join('\n'));
      }
      expect(pages.filter(p => p.four.length > 4).map(p => `${p.at}: ${p.four.join(' | ')}`)).toEqual([]);
      expect(pages.flatMap(p => p.moved.map(m => `${p.at}: ${m}`))).toEqual([]);
      expect(pages.flatMap(p => p.numbered.map(n => `${p.at}: ${n}`))).toEqual([]);
      expect(pages.flatMap(p => p.ground.map(g => `${p.at}: ${g}`))).toEqual([]);
      expect(pages.flatMap(p => p.outside.map(o => `${p.at}: ${o}`))).toEqual([]);
      expect(pages.filter(p => p.marks > 0 && !MonoHour.placed.has(p.mode)).map(p => p.at)).toEqual([]);
      // The place's card, once lifted out of the telling's way, stays there: it had stood at three heights over a new
      // life's first pages at 390, and whoever is here moved with it (29 December, OR-12476).
      const cards = pages.filter(p => p.mode === 'explore' && p.card !== undefined).map(p => p.card!);
      expect(cards.filter((c, i) => i > 0 && c !== cards[i - 1]).length).toBeLessThanOrEqual(1);
      expect(cards.length > 5).toBe(size.width < 600);
      // The walk reached play, and a place at rest among it.
      expect(pages.filter(p => p.mode === 'explore').length).toBeGreaterThan(5);
      expect(errors).toEqual([]);
      await page.close();
    }, 600000);
  }
});
