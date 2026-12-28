/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { WholeLines } from './support/whole-lines';

// The conversation page composes with a painting and without one (OR-1092, OR-1088, the owner, 26 November: its
// composition had been borrowed from the portraits, the name set large over them, and broke without one). Nothing is
// set over the likeness. The page is the place's own (DR-527, the owner, 28 December: "ideally conversation reads as
// 'just' the scene page with the individual interlocutor sitting presented against the normal scene background"): on
// a wide screen the place's painting over the whole page, whoever is spoken with in it, their name where the place's
// stands on its own page (out of what is read: OR-11373), level with what is said and clear of it and of their face,
// and no card on the line between likeness and words (DR-422's, which the owner would not have drawn); on a narrow
// screen their name under the likeness, at the head of the words. Without a painting a plate stands in the place on a
// wide screen, and on a narrow one the page is the conversation alone, the emblem beside the name.
class Composed {
  static async read(page: Page) {
    return page.evaluate(() => {
      const box = (s: string) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect();
        return r && r.width > 0 && r.height > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : undefined; };
      const probe = document.createElement('span'); probe.style.font = 'var(--type-heading)'; document.body.append(probe);
      const heading = getComputedStyle(probe).fontSize; probe.remove();
      const name = document.querySelector('.talk .speaker .n');
      return { heading, name: name && getComputedStyle(name).fontSize, inDialogue: !!name?.closest('.dialogue'),
        overPainting: document.querySelectorAll('.sitter :is(h1, .n, .r, .when)').length,
        sitter: box('.talk .sitter')!, dialogue: box('.talk .dialogue')!, plate: box('.talk .sitter .plate'),
        likeness: box('.talk .sitter > img')!, place: box('.talk .sitter .scene-surface'),
        seal: box('.talk .speaker .seal'),
        speaker: box('.talk .speaker'), first: box('.talk .lines .line') };
    });
  }
}
// (The page with no painting, the plate in the likeness's column, is met by no one in the first scene now that everyone
// met is painted; its composition is held where a people with no sheet is met: OR-2703.)
describe.skipIf(!process.env.KYRIE_BROWSER)('the conversation page, composed', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-talk-composed-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const [width, height] of [[1280, 800], [820, 1180], [390, 844]] as const) {
    it(`with a painting at ${width}`, async () => {
      const { page, driver, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=lost' });
      // A scripted life, which meets the carter on the causeway (MonoBrowser.scripted: a life made at creation meets
      // what is drawn by who it is: since names-1219, the pedlar).
      await MonoBrowser.scripted(page, 'a1', 'kin'); await driver.settle();
      // The carter on the causeway, painted now (everyone met is, by calling and people: 054da1117): the painting
      // holds no words, the name heads the exchange in its own column.
      await page.locator('ol.led [data-choice$="#talk"]').first().click(); await driver.settle();
      const painted = await Composed.read(page);
      // One likeness; behind one of the owner's sitters, the place they are met in (OR-8557), as the carter is since
      // the sittings of 27 December.
      expect(await page.locator('.talk .sitter > img').count()).toBe(1);
      expect([painted.inDialogue, painted.overPainting, painted.seal]).toEqual([false, 0, undefined]);
      expect(parseFloat(painted.name!)).toBeLessThan(parseFloat(painted.heading));
      const card = painted.speaker!, words = painted.first!, line = painted.dialogue.x;
      if (width >= 1024) {
        // The place over the whole page, behind whoever is spoken with and about what is said.
        expect([painted.sitter.w, painted.place?.w]).toEqual([width, width]);
        expect(painted.dialogue.x + painted.dialogue.w).toBeLessThan(width);
        // Their name at the place's own corner: level with what is said, clear of it, and of their likeness.
        expect([card.x + card.w <= line, Math.abs(card.y - painted.dialogue.y) <= 1, card.x + card.w <= words.x,
          painted.likeness.y >= card.y + card.h - 1]).toEqual([true, true, true, true]);
      } else {
        expect(card.y).toBeGreaterThanOrEqual(painted.sitter.y + painted.sitter.h - 1);
        expect(card.y + card.h).toBeLessThanOrEqual(words.y + 1);
      }
      if (width === 390) {
        const scroll = await page.evaluate(() => {
          const talk = document.querySelector<HTMLElement>('.talk')!;
          const lines = document.querySelector<HTMLElement>('.talk .lines')!;
          const extra = document.createElement('p');
          extra.textContent = 'A long conversation. '.repeat(100);
          lines.append(extra);
          talk.scrollTop = talk.scrollHeight;
          const zone = document.createElement('div');
          zone.style.cssText = 'position:fixed;inset:var(--safe-t) 0 var(--safe-b);pointer-events:none';
          document.body.append(zone);
          const safe = zone.getBoundingClientRect(), of = lines.closest('.dialogue')!;
          // Where the words are seen: the page's box goes to the glass's edges, so that nothing of the place shows in
          // a band above and below it, and what scrolls is hidden in the clearances, under the likeness or its ground.
          const words = (y: number) => [40, 120, 195, 270, 350].filter(x => document.elementsFromPoint(x, y)
            .findIndex(e => of.contains(e)) === 0).length;
          const result = { above: words(safe.top - 3) + words(safe.top / 2), below: words(safe.bottom + 3),
            within: words((safe.top + safe.bottom) / 2), scrolled: talk.scrollTop,
            overflow: getComputedStyle(talk).overflowY };
          zone.remove(); extra.remove();
          return result;
        });
        expect(scroll.overflow).toBe('auto');
        expect(scroll.scrolled).toBeGreaterThan(0);
        expect(scroll.within).toBeGreaterThan(0);
        expect([scroll.above, scroll.below]).toEqual([0, 0]);
      }
      expect(errors).toEqual([]);
      await page.close();
    }, 180000);
  }
  for (const [width, height] of [[1280, 800], [390, 844]] as const) {
    it(`with every line whole at ${width}, wherever it is scrolled to`, async () => {
      const { page, driver, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=lost' });
      expect(await WholeLines.talk(page, driver)).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  }
});
