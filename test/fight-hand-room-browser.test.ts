/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SheetCamera, type SheetMiss } from '../scripts/contact-sheet-camera';
import { SheetHour } from '../scripts/contact-sheet-hour';

// The fight's hand has room for its rows (OR-8306; the lead, 13 December: "on a phone the fight offers one move whole,
// with Flee faded under it … the game's most important page"): the rows seen whole, each inside the safe zone and
// inside what the hand's own scroller shows, at a desk's 1280 by 800 and an upright tablet's 820 by 1180 all four of
// the fight's kinds of move and more, on a phone's 390 by 844 three at least; the hand ending at the zone's foot
// (OR-8297) is not paid for by rows out of view. The contact sheets' first fight (SheetHour: a1's warrior, the wolves
// at the bailey, three of them on the field), its rows read as its picture is taken.
const rows = (page: Page) => page.locator('.fight .hand-menu > button').count();
const whole = (page: Page) => page.evaluate(() => {
  const zone = innerHeight * 0.9, rows = [...document.querySelectorAll('.fight .hand-menu > button')];
  const scroller = document.querySelector('.fight > .slot > .moves')?.getBoundingClientRect();
  return rows.filter(b => {
    const r = b.getBoundingClientRect();
    return r.height > 0 && r.bottom <= zone + 0.5 && (!scroller || (r.top >= scroller.top - 0.5
      && r.bottom <= scroller.bottom + 0.5));
  }).length;
});

describe.skipIf(!process.env.KYRIE_BROWSER)('the fight\'s hand has room for its rows', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-hand-room-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1280, 800, 4], [820, 1180, 4], [390, 844, 3]] as const)('at %ix%i, %i rows whole at least',
    async (width, height, least) => {
      const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height },
        { site, query: '?world=a1&origin=lost' });
      page.setDefaultTimeout(30000);
      const seen: number[] = [], misses: SheetMiss[] = [];
      // The camera of the sheets' walk, the rows counted when the fight is pictured (and its pictures kept apart).
      const cam = new (class extends SheetCamera {
        override async shot(name: string, caption: string): Promise<void> {
          if (name === 'fight') { await d.settle(); await page.waitForTimeout(600); seen.push(await whole(page), await rows(page)); }
          return super.shot(name, caption);
        }
      })(page, d, { out: site, size: `${width}x${height}`, walk: 'hand', shots: [], misses });
      const hour = new SheetHour(page, d, cam);
      await hour.opening();
      await hour.fight();
      expect(seen.length, misses.map(m => `${m.step}: ${m.why.slice(0, 600)}`).join('\n')).toBe(2);
      expect(seen[0]).toBeGreaterThanOrEqual(Math.min(least, seen[1]!));
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
});
