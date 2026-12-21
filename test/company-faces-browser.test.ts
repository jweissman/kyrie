/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Turned } from './support/turned';
import { CharacterCompanies } from './support/character-companies';

// The company's likenesses sit in their frames (the owner, 4 December: "Please be sure party member's portraits are
// aligned with their containers; I keep seeing issues there"; OR-7412): on the character's page, with a company of
// one, three and five (one of them known by an old master's half-length painting), at a laptop's 1280 and 1440, a
// desk's 1920 and a phone's 390, each likeness's frame is square and round, its painting fills it (no bare edge, the
// image's box covering the frame's) with its middle inside it; each sits inside its own row and the company's row
// inside the head, in the page's flow, overlapping no words of the sheet (nothing floats over text: it had floated
// over the pack). The faces are held by their own point (LikenessFrames: test/small/sheet-word-or-number). Opt in with
// KYRIE_BROWSER=1.
interface Framed { where: string; square: boolean; round: boolean; fills: boolean; centred: boolean; inside: boolean }
class Frames {
  static measure(page: Page, where: string): Promise<{ frames: Framed[]; floating: string[]; over: string[] }> {
    return page.evaluate(at => {
      const box = (e: Element) => e.getBoundingClientRect();
      const frames = [...document.querySelectorAll('.character :is(.head-of .likeness, .roster .face)')].map(e => {
        const r = box(e), img = e.querySelector(':scope > img'), i = img ? box(img) : r;
        const holder = box(e.closest('.roster > .act') ?? e.closest('.head-of')!);
        const radius = getComputedStyle(e).borderTopLeftRadius;
        const who = e.closest('.roster') ? `the company's ${e.closest('.act')?.textContent}` : 'the head';
        return { where: `${at}: ${who}`,
          square: Math.abs(r.width - r.height) <= 0.6 && r.width >= 32,
          round: radius.endsWith('%') ? parseFloat(radius) >= 50 : parseFloat(radius) >= r.width / 2 - 0.5,
          fills: i.left <= r.left + 0.5 && i.top <= r.top + 0.5 && i.right >= r.right - 0.5
            && i.bottom >= r.bottom - 0.5,
          centred: (i.left + i.right) / 2 >= r.left && (i.left + i.right) / 2 <= r.right
            && (i.top + i.bottom) / 2 >= r.top && (i.top + i.bottom) / 2 <= r.bottom,
          inside: r.left >= holder.left - 0.5 && r.right <= holder.right + 0.5 && r.top >= holder.top - 0.5
            && r.bottom <= holder.bottom + 0.5 };
      });
      const roster = document.querySelector('.character .members.roster');
      const floating = roster && ['fixed', 'absolute', 'sticky'].includes(getComputedStyle(roster).position)
        ? [`${at}: the company's row is ${getComputedStyle(roster).position}`] : [];
      // Across the top of the page, above the frame's columns
      // (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28)).
      const frame = box(document.querySelector('.character .sheet-frame')!), nav = roster ? box(roster) : undefined;
      if (nav && nav.bottom > frame.top + 0.5) { floating.push(`${at}: not above the frame`); }
      const words = [...document.querySelectorAll(
        '.character :is(.who-is, .values, .saves, .sheet-frame, .gauges, .development, .progress)')];
      const over = !nav ? [] : words.filter(w => {
        const b = box(w);
        return b.width > 0 && b.left < nav.right - 0.5 && b.right > nav.left + 0.5 && b.top < nav.bottom - 0.5
          && b.bottom > nav.top + 0.5;
      }).map(w => `${at}: over .${w.className.split(' ')[0]}`);
      return { frames, floating, over };
    }, where);
  }
  static wrong(frames: Framed[]): string[] {
    return frames.filter(f => !(f.square && f.round && f.fills && f.centred && f.inside))
      .map(f => `${f.where}${f.square ? '' : ' not square'}${f.round ? '' : ' not round'}${f.fills ? '' : ' not filled'}`
        + `${f.centred ? '' : ' off its middle'}${f.inside ? '' : ' out of its row'}`);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the company\'s likenesses in their frames', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-company-faces-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  const sizes = [[1280, 800], [1440, 900], [1920, 1080], [390, 844]] as const;
  for (const company of CharacterCompanies.all) {
    it(`fill their frames with ${company.caption}, at ${sizes.map(s => s[0]).join(', ')}`, async () => {
      const text = await CharacterCompanies.save(company);
      const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
        { site, query: '' });
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
      await d.mode('c');
      await page.waitForSelector('.character .head-of');
      await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)));
      const read = await Turned.each(page, sizes, size => Frames.measure(page, size));
      const frames = read.flatMap(r => r.frames);
      const many = company.members.length > 1;
      // Every member drawn at every size, by their likeness (the head's, and each face of the company's row).
      expect(frames.length).toBe(sizes.length * (many ? company.members.length + 1 : 1));
      expect(Frames.wrong(frames)).toEqual([]);
      expect(read.flatMap(r => [...r.floating, ...r.over])).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
