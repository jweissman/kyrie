/// <reference lib="dom" />
// The company chosen where they stand (OR-308, the owner's playtests of 23-24 November: the roster took some 40% of
// the backstage to choose among four; DR-487): on the character's page they stand together across its top, the page's
// rail, which does not scroll away with the sheet (OR-8545; above the frame's columns since
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): they choose whose page it is, so they
// head it), in the page's flow (OR-7412: it had floated over the pack at the foot of the right side, and nothing floats
// over text), inside the safe zone, taking no more than an eighth of the page, the one likeness there of whoever is
// shown; each the choice of whose page it is, the one shown standing forward. At a desk's size and a phone's. Opt in
// with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

const roster = (page: Page) => page.evaluate(() => {
  const nav = document.querySelector('.book-frame > .members.roster > .together')!.getBoundingClientRect();
  const shell = getComputedStyle(document.querySelector('.shell')!), px = (v: string) => {
    const probe = document.createElement('div'); probe.style.width = v; document.body.append(probe);
    const w = probe.getBoundingClientRect().width; probe.remove(); return w;
  };
  // What they themselves take, first to last, the page's margins about them apart.
  const faces = [...document.querySelectorAll('.book-frame > .members.roster .fighter')].map(e => e.getBoundingClientRect());
  const across = Math.max(...faces.map(f => f.right)) - Math.min(...faces.map(f => f.left));
  const down = Math.max(...faces.map(f => f.bottom)) - Math.min(...faces.map(f => f.top));
  return { share: (across * down) / (innerWidth * innerHeight),
    inside: nav.right <= innerWidth - px(shell.getPropertyValue('--safe-r')) + 1
      && nav.bottom <= innerHeight - px(shell.getPropertyValue('--safe-b')) + 1,
    flowing: getComputedStyle(document.querySelector('.book-frame > .members.roster')!).position === 'static',
    here: document.querySelector('.members.roster .forward > .act')?.getAttribute('data-choice'),
    pictured: document.querySelectorAll('.character .likeness').length,
    who: document.querySelector('.character h2.who')?.textContent };
});
describe.skipIf(!process.env.KYRIE_BROWSER)('the company chosen where they stand', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-roster-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`stands together over the page, in its flow, at ${size.width}×${size.height}`, async () => {
      const { page, driver: d, errors } = await MonoBrowser.page(browser, size, { site, query: '?campaign=low-water' });
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      await d.mode('c');
      await page.waitForSelector('.book-frame > .members.roster .act');
      // The leaf come up (folio.css, leaf-up: 220 ms), the roster measured where it stands: measured while the leaf
      // was still rising, it stood two pixels low, past the safe zone at 390.
      await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)));
      const faces = page.locator('.book-frame > .members.roster .act');
      expect(await faces.count()).toBeGreaterThan(1);
      const first = await roster(page);
      expect([first.share < 0.125, first.inside, first.flowing, first.pictured]).toEqual([true, true, true, 0]);
      // Another chosen: the page is theirs, and they stand forward.
      const other = await faces.nth(1).getAttribute('data-choice');
      await faces.nth(1).click(); await d.settle();
      const then = await roster(page);
      expect([then.here, then.who !== first.who]).toEqual([other, true]);
      if (process.env.KYRIE_SHOTS) { await page.screenshot({ path: `${process.env.KYRIE_SHOTS}/roster-${size.width}.png` }); }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
