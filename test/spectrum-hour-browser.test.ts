/// <reference lib="dom" />
// The Spectrum's first hour, a census of its pages (the owner, 29 November: "maybe we do try to spend a thread
// iterating on that and making it as deep as we can as a client"; OR-2222): from the title and Options through a life
// made step by step, the opening, the first scene, a talk, a trade (a ware bought and a thing sold, by the keys at a
// desk and by touch on a phone), the character's page, the barrow's stair and its first fight fought through. Every
// page is drawn by one of the Spectrum's templates (none left to the painted page), none blank, the diamond in the
// screen's bottom right cell on each, nothing running past the screen's side (the owner: a long subtitle had flexed a
// trade's row off the page), and nothing thrown. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { ZxHour } from './support/zx-hour';

describe.skipIf(!process.env.KYRIE_BROWSER)('the Spectrum\'s first hour', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-spectrum-hour-')); await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  // The mid widths too, where the fight's foes region is narrowest (1024 by 768, and a tablet's 820 by 1180): a foe's
  // name had been cut there every round.
  for (const size of [{ width: 1280, height: 800, touch: false }, { width: 390, height: 844, touch: true },
    { width: 1024, height: 768, touch: false }, { width: 820, height: 1180, touch: true },
    // A laptop's windows, where a conversation's rows had stood under the painted page's foot (the owner, 29 November).
    { width: 1366, height: 650, touch: false }, { width: 1536, height: 730, touch: false }]) {
    it(`draws every page of it, none blank or left to the painted page, at ${size.width} by ${size.height}`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '?render=spectrum&opening&origin=kin',
        pointer: size.touch });
      const hour = new ZxHour(page, size.touch);
      await hour.begin();
      console.log('PHONE BOUNDS', await page.evaluate(() =>
        ['.zx', '.zx-box', '.zx-row'].map(selector => {
          const e = document.querySelector(selector)!, r = e.getBoundingClientRect();
          return [selector, r.left, r.right, e.clientWidth, e.scrollWidth, innerWidth];
        })));
      await hour.opening();
      const traded = await hour.town();
      const rounds = await hour.fight();
      const census = hour.pages;
      if (process.env.KYRIE_ZX_SHOTS) { console.log(census.map(p => `${p.at} [${p.template}] ${p.where} ${p.rows}`).join('\n'), traded); }
      expect(census.filter(p => p.fallback || p.blank).map(p => p.at)).toEqual([]);
      expect(census.filter(p => !p.diamond).map(p => p.at)).toEqual([]);
      expect(census.flatMap(p => p.overflow.map(o => `${p.at}: ${o}`))).toEqual([]);
      expect(new Set(census.map(p => p.template))).toEqual(new Set(['page', 'scene', 'talk', 'trade', 'book', 'fight']));
      expect(traded).toEqual({ bought: true, sold: true });
      expect(rounds).toBeGreaterThan(0);
      // The fight's three regions fixed by the grid: no box moved as a row was lit or the log grew (ZxField).
      expect(hour.moved).toEqual([]);
      // A likeness's face held in the cells the box of words leaves (talk, trade, the character), measured.
      expect(census.filter(p => p.face && p.face !== 'held').map(p => `${p.at}: ${p.face}`)).toEqual([]);
      expect(census.some(p => p.face === 'held')).toBe(true);
      expect(census.length).toBeGreaterThan(25);
      expect(errors).toEqual([]);
      await page.close();
    }, 600000);
  }
});
