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
// set over the likeness. On a wide screen (DR-548, OR-13523; the owner, 29 December: "going back to the black rhs
// design … flush with the bottom and right (and always as full-height as we can represent)") the right side is plain
// black from the page's head to its foot, their name at its head (out of what is read: OR-11373) and what is said
// under it; the place is on the left, and whoever is spoken with stands in it on the page's foot, as tall as it holds
// or as wide as leaves the whole of them to be seen, against the black or, cut by the painter on the left, the page's
// own edge. On a narrow screen their name is under the likeness, at the head of the words. Without a painting a plate
// stands in the place on a wide screen, and on a narrow one the page is the conversation alone, the emblem beside the
// name.
class Composed {
  static async read(page: Page) {
    return page.evaluate(() => {
      const box = (s: string) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect();
        return r && r.width > 0 && r.height > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : undefined; };
      // The figure's own box, by where the engine says its paint is, and the side it stands to.
      const figure = () => {
        const img = document.querySelector<HTMLElement>('.talk .sitter > img')!, r = img.getBoundingClientRect();
        const [left, crown, right, foot] = ['left', 'crown', 'right', 'foot'].map(v => Number(img.style.getPropertyValue(`--${v}`)));
        return { side: img.dataset.side, left: r.x + left! * r.width, right: r.x + right! * r.width,
          crown: r.y + crown! * r.height, foot: r.y + foot! * r.height };
      };
      const probe = document.createElement('span'); probe.style.font = 'var(--type-heading)'; document.body.append(probe);
      const heading = getComputedStyle(probe).fontSize; probe.remove();
      const name = document.querySelector('.talk .speaker .n');
      return { heading, name: name && getComputedStyle(name).fontSize, inDialogue: !!name?.closest('.dialogue'),
        overPainting: document.querySelectorAll('.sitter :is(h1, .n, .r, .when)').length,
        sitter: box('.talk .sitter')!, dialogue: box('.talk .dialogue')!, plate: box('.talk .sitter .plate'),
        figure: figure(), place: box('.talk .sitter .scene-surface'),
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
  for (const [width, height] of [[1280, 800], [1600, 950], [820, 1180], [390, 844]] as const) {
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
        // The place and the likeness on the left, to the page's head and foot, and nothing of them under the words.
        const { sitter, figure: f, dialogue } = painted, black = sitter.x + sitter.w;
        expect([sitter.x, sitter.y, sitter.h, painted.place?.w]).toEqual([0, 0, height, sitter.w]);
        expect([black <= line + 1, card.x >= black - 1, dialogue.x + dialogue.w < width]).toEqual([true, true, true]);
        // Their name over what is said, in the safe zone, and out of what scrolls.
        expect([card.y >= height * .08, card.y + card.h <= words.y + 1]).toEqual([true, true]);
        // The figure on the page's foot, against the black or the page's own edge, the head whole on the page, as tall
        // as the page holds or as wide as the room it has.
        expect(Math.abs(f.foot - height)).toBeLessThanOrEqual(2);
        expect(Math.abs(f.side === 'left' ? f.left : f.right - black)).toBeLessThanOrEqual(2);
        expect([f.crown >= height * .05, f.left >= -2, f.right <= black + 2]).toEqual([true, true, true]);
        const tall = (f.foot - f.crown) / height, wide = (f.right - f.left) / sitter.w;
        expect(Math.max(tall / .94, wide)).toBeGreaterThan(.98);
        expect(tall).toBeGreaterThan(width === 1280 ? .75 : .9);
      } else {
        // The head under the marks in the glass's corner, and the figure down past the band's foot.
        expect(painted.figure.crown).toBeGreaterThanOrEqual(50);
        expect(painted.figure.foot).toBeGreaterThanOrEqual(painted.sitter.y + painted.sitter.h - 2);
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
