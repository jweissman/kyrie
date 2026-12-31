/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SheetContrast } from '../scripts/contact-sheet-contrast';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Turned } from './support/turned';
import { CharacterCompanies } from './support/character-companies';

// The company's likenesses sit in their places (the owner, 4 December: "Please be sure party member's portraits are
// aligned with their containers; I keep seeing issues there"; OR-7412): on the character's page, with a company of
// one, three and five, at a laptop's 1280 and 1440, a desk's 1920 and a phone's 390. One alone is a square round
// frame, its painting filling it with its middle inside it. More stand together (DR-487): each picture loaded, about
// the middle of its own place, all the sitters at one distance, each name whole and under its own face; and the
// company in the page's flow over the sheet, over none of its words (nothing floats over text: it had floated over the
// pack). A face is held by its own point (LikenessFrames: test/small/sheet-word-or-number). Opt in with
// KYRIE_BROWSER=1.
interface Framed { where: string; wrong: string[] }
class Frames {
  static measure(page: Page, where: string): Promise<{ frames: Framed[]; floating: string[]; over: string[] }> {
    return page.evaluate(at => {
      const box = (e: Element) => e.getBoundingClientRect();
      const say = (said: [boolean, string][]) => said.filter(([ok]) => !ok).map(([, w]) => w);
      const alone = [...document.querySelectorAll('.character .head-of .likeness')].map(e => {
        const r = box(e), i = box(e.querySelector(':scope > img')!), holder = box(e.closest('.head-of')!);
        const radius = getComputedStyle(e).borderTopLeftRadius, x = (i.left + i.right) / 2, y = (i.top + i.bottom) / 2;
        return { where: `${at}: the head`, wrong: say([[Math.abs(r.width - r.height) <= 0.6 && r.width >= 32, 'not square'],
          [radius.endsWith('%') ? parseFloat(radius) >= 50 : parseFloat(radius) >= r.width / 2 - 0.5, 'not round'],
          [i.left <= r.left + 0.5 && i.top <= r.top + 0.5 && i.right >= r.right - 0.5 && i.bottom >= r.bottom - 0.5, 'not filled'],
          [x >= r.left && x <= r.right && y >= r.top && y <= r.bottom, 'off its middle'],
          [r.left >= holder.left - 0.5 && r.right <= holder.right + 0.5, 'out of its row']]) };
      });
      const stood = [...document.querySelectorAll('.roster .fighter')], places = stood.map(e => {
        const r = box(e), img = e.querySelector<HTMLImageElement>('.face > img'), i = img ? box(img) : r;
        const name = e.querySelector('.n b')!, n = box(name);
        // Where the face is meant to stand from the middle of its place, by who is on either side (Stances, DR-610).
        const aside = img?.closest('.face.figure') ? Number(getComputedStyle(img).getPropertyValue('--aside') || 0) * i.width : 0;
        return { where: `${at}: ${name.textContent}`, tall: img?.closest('.face.figure') && !e.matches('.forward') ? Math.round(i.height) : 0,
          wrong: say([[!!img?.naturalWidth, 'no picture'], [Math.abs((i.left + i.right) / 2 - aside - (r.left + r.right) / 2) <= 1, 'off its place'],
            [name.scrollWidth <= name.clientWidth + 1, 'its name cut'], [n.left >= r.left - 0.5 && n.right <= r.right + 0.5, 'its name out of its place'],
            [n.top > r.top + r.height * 0.5, 'its name over its face']]) };
      });
      const heights = new Set(places.map(p => p.tall).filter(Boolean));
      const roster = document.querySelector('.members.roster');
      const floating = [...heights.size > 1 ? [`${at}: at ${heights.size} distances`] : [],
        ...roster && ['fixed', 'absolute', 'sticky'].includes(getComputedStyle(roster).position)
          ? [`${at}: the company is ${getComputedStyle(roster).position}`] : []];
      // Across the top of the page, above the frame's columns
      // (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28)).
      const frame = box(document.querySelector('.character .member-profile')!), nav = roster ? box(roster) : undefined;
      if (nav && nav.bottom > frame.top + 0.5) { floating.push(`${at}: not above the frame`); }
      const words = [...document.querySelectorAll(
        '.character :is(.who-is, .values, .saves, .member-profile, .gauges, .development, .progress)')];
      const over = !nav ? [] : words.filter(w => {
        const b = box(w);
        return b.width > 0 && b.left < nav.right - 0.5 && b.right > nav.left + 0.5 && b.top < nav.bottom - 0.5
          && b.bottom > nav.top + 0.5;
      }).map(w => `${at}: over .${w.className.split(' ')[0]}`);
      return { frames: [...alone, ...places.map(({ where: w, wrong }) => ({ where: w, wrong }))], floating, over };
    }, where);
  }
  static wrong(frames: Framed[]): string[] {
    return frames.filter(f => f.wrong.length).map(f => `${f.where}: ${f.wrong.join(', ')}`);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the company\'s likenesses in their places', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-company-faces-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  const sizes = [[1280, 800], [1440, 900], [1920, 1080], [390, 844]] as const;
  for (const company of CharacterCompanies.all) {
    it(`sit in them with ${company.caption}, at ${sizes.map(s => s[0]).join(', ')}`, async () => {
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
      // Every member drawn at every size, once: alone in the head, or standing with the others.
      expect(frames.length).toBe(sizes.length * company.members.length);
      expect(Frames.wrong(frames)).toEqual([]);
      expect(read.flatMap(r => [...r.floating, ...r.over])).toEqual([]);
      if (company.members.length > 4) {
        await page.setViewportSize({ width: 390, height: 844 });
        const door = '.sheet-menu [data-choice="rehearsal"]';
        for (let i = 0; i < 5 && !await page.locator(door).count(); i++) {
          await d.click('.sheet-menu [data-choice="else"]');
        }
        await d.click(door); await page.waitForSelector('.company-table .together');
        await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)));
        // Backstage each has 62 pixels of a phone, and their names had lain on white collars, at 1.9 to 1 (OR-12672).
        const { lines, worst } = await SheetContrast.measure(page);
        expect(lines).toBeGreaterThan(company.members.length);
        expect(worst.filter(l => !l.pass).map(l => `${l.text} ${l.ratio}`)).toEqual([]);
      }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
