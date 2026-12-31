/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SetOut } from './support/set-out';

// Every word of the resting page on a ground (OR-11251; DR-409; the owner, 24 December: "tons of text outside of any
// scrim"). The page is read whole, not a list of the parts known to be on it, so that a line a later change sets on
// the bare painting is found: each run of words drawn, and the nearest thing behind it that is solid enough to read
// by. Along the first rows a warrior's kin life is led by, at a desk and a phone, the hand on each row in turn, whose
// look had been drawn bare under the rows; and the aim said once.
class Grounds {
  // The words on nothing, with where they stand.
  static bare(page: Page): Promise<string[]> {
    return page.evaluate(() => {
      const out: string[] = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const alpha = (c: string) => c === 'transparent' ? 0 : Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(c)?.[1] ?? 1);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const words = (n.textContent ?? '').trim(), of = document.createRange();
        of.selectNodeContents(n);
        const b = of.getBoundingClientRect();
        // What an act came to is plain words by the owner's word (25 December, OR-11370: "plain text that faded away,
        // no scrim"), read by the dark edge of its own letters (test/small/toasts).
        if (n.parentElement?.closest('.toast-line')) { continue; }
        if (!words || b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight) { continue; }
        let seen = 1, ground = 0;
        for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.visibility === 'hidden') { seen = 0; }
          seen *= Number(s.opacity);
          // What fills the window is behind the painting, not before it.
          const r = e.getBoundingClientRect(), whole = r.width >= innerWidth - 2 && r.height >= innerHeight - 2;
          if (!whole) { ground = 1 - (1 - ground) * (1 - alpha(s.backgroundColor)); }
        }
        if (seen > 0.05 && ground < 0.5) { out.push(`${Math.round(b.x)},${Math.round(b.y)}: ${words.slice(0, 80)}`); }
      }
      return out;
    });
  }
  // How often the aim is said on the page, in the words its head has it in.
  static aims(page: Page): Promise<number> {
    return page.evaluate(() => {
      const plain = (t: string) => t.replace(/[.…]+$/, '').toLowerCase();
      const aim = plain(document.querySelector('[data-id="aim"]')?.textContent ?? '');
      return aim ? plain(document.body.innerText).split(aim).length - 1 : 1;
    });
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('the words of the resting page', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-grounds-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`each stand on a ground at ${size.width}×${size.height}, each row under the hand`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '?world=s0&origin=kin' });
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      const found: string[] = [];
      let aims = 0;
      for (let step = 0; step < 5; step++) {
        await page.waitForTimeout(900);
        // Every row under the hand in turn: the page takes no notice of the first a hand not yet moved rests on.
        for (const row of await page.locator('.glance .choice-row').all()) {
          await row.hover();
          await page.waitForTimeout(120);
          found.push(...(await Grounds.bare(page)).map(w => `${step}: ${w}`));
        }
        aims = Math.max(aims, step > 1 ? await Grounds.aims(page) : 0);
        const next = page.locator('.choice-row[data-aspects*="undertaking"], .choice-row[data-act^="exit:"], '
          + '.choice-row[data-act^="follow:"]').first();
        await next.click();
      }
      expect(found).toEqual([]);
      expect(aims).toBe(1);
      // The reading itself: a line set on the painting is found.
      await page.evaluate(() => { document.querySelector('.world-page')!.insertAdjacentHTML('beforeend',
        '<p style="position: absolute; top: 90px; left: 40px; margin: 0">On nothing</p>'); });
      expect((await Grounds.bare(page)).join()).toContain('On nothing');
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  }
});
