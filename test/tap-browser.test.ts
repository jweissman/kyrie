/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { SetOut } from './support/set-out';

// A tap commits, at once, everywhere (the owner's play of the live build, IG-07: "Long-click is a mess and doesn't work
// at all. I click, and nothing happens"): a creation card is chosen by one click, or one tap on a tablet, and a
// sustained act (the search on the rail, a wait) is done by one click or one tap, its pointer released at once, with no
// mark that fills and nothing held. At a laptop's 1280 by 800 with a mouse, and an iPad upright by touch.
class Tapping {
  static told(d: MonoDriver) { return d.inspect().then(s => s.log.length); }
  // One press and release, at once: a click with a mouse, a tap on a touch screen.
  static async once(page: Page, selector: string, touch: boolean) {
    const at = page.locator(selector).first();
    await at.scrollIntoViewIfNeeded();
    if (touch) { await at.tap(); } else { await at.click({ delay: 0 }); }
  }
  // A sustained act drawn now: the search on the rail where there is one to make, else a wait in the time lens.
  static async sustained(page: Page, d: MonoDriver): Promise<string> {
    const search = '.scene-rail .rail-mark.by-glyph[data-act]';
    if (await page.locator(search).count()) { return search; }
    if (!await page.locator('.glance .lens-time').count()) { await d.click('.rail-mark.opens-wait'); }
    // Of its rows the acts, no way among them: what the scene leads with stands over a lens (LensKept).
    return '.glance .lens-time [data-act]:not([data-act^="exit:"]):not([data-act^="travel:"])';
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a tap commits', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-tap-'));
    await SiteBuild.site(site);
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1280, 800, false], [820, 1180, true]] as const)('at %ix%i (touch: %s)', async (width, height, touch) => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width, height },
      { site, pointer: touch, query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page); await d.settle();
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await d.enter();
    // A sustained act: done by one press, at once.
    const act = await Tapping.sustained(page, d), told = await Tapping.told(d);
    expect(await page.locator(act).count()).toBeGreaterThan(0);
    await Tapping.once(page, act, touch); await d.settle();
    expect(await Tapping.told(d)).toBeGreaterThan(told);
    expect(await page.locator('[data-hold], .ix-reticle').count()).toBe(0);
    // And by its key, once, where the keys are: another of them, the one just done being held to be done again
    // (Frame.repeat, OR-2226: a press of it alone reads nothing).
    if (!touch) {
      const now = await Tapping.told(d), again = `${await Tapping.sustained(page, d)}:not([data-press="hold"])`;
      expect(await page.locator(again).count()).toBeGreaterThan(0);
      await page.locator(again).first().focus();
      await page.keyboard.press('Enter'); await d.settle();
      expect(await Tapping.told(d)).toBeGreaterThan(now);
    }
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
});
