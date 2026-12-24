/// <reference lib="dom" />
// The way out of play, in the browser (the owner, 29 November, night, OR-4480: "I got pretty frustrated not being able
// to find the options page or 'start a new life' for a character; resorted to hard-refresh which we really don't want
// to train people to do"), in both clients, mono and the Spectrum, at a desk's 1366 by 650 and a phone's 390 by 844:
// from a place and from a conversation, Escape reaches the game's page within two presses; its quiet mark opens it,
// and stands inside the window at Options' Larger; A new life, held, begins a new life with no reload of the page.
// The headless pins are test/features/interface/way-out.pin. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

class WayOut {
  static readonly gamePage = '[data-mode="game"], .zx [data-row="anew"]';
  static readonly play = '[data-mode="explore"], [data-mode="prologue"], .zx[data-template="scene"]';
  static async mode(page: Page): Promise<string> {
    return page.evaluate(() => (window as unknown as { kyrieMono: { inspect: () => { mode: string } } })
      .kyrieMono.inspect().mode);
  }
  // Escape pressed until the game's page is up, at most twice: how many it took.
  static async escape(page: Page): Promise<number> {
    for (let n = 1; n <= 2; n++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      if (await WayOut.mode(page) === 'game') { return n; }
    }
    return 3;
  }
  static async begun(page: Page, spectrum: boolean) {
    if (spectrum) {
      await page.waitForSelector('.zx [data-row]', { timeout: 120000 });
      await page.locator('.zx [data-row]', { hasText: /set out now/i }).first().click();
    } else {
      await page.waitForSelector('[data-action="start"]', { timeout: 120000 });
      await page.click('[data-action="start"]');
    }
    await page.waitForFunction(() => ['explore', 'prologue'].includes((window as unknown as {
      kyrieMono: { inspect: () => { mode: string } } }).kyrieMono.inspect().mode), undefined, { timeout: 120000 });
  }
  static async inside(page: Page): Promise<boolean> {
    await page.waitForSelector('[data-control="game-mark"]');
    return page.evaluate(() => {
      const r = document.querySelector('[data-control="game-mark"]')?.getBoundingClientRect();
      return !!r && r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the way out of play', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-wayout-')); await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const render of ['painted', 'spectrum'] as const) {
    for (const size of [{ width: 1366, height: 650 }, { width: 390, height: 844 }]) {
      it(`is reached by Escape and its mark, and begins a new life with no reload, ${render} at ${size.width}`, async () => {
        const { page, errors } = await MonoBrowser.page(browser, size, { site, query: `?world=a1&origin=wanderer&render=${render}` });
        page.setDefaultTimeout(60000);
        await WayOut.begun(page, render === 'spectrum');
        // A mark of this page's life: gone if the page is ever loaded again.
        await page.evaluate(() => { (window as unknown as { wayOut: number }).wayOut = 1; });
        // From the place: Escape, within two presses (the opening's first Escape goes straight on to the place).
        expect(await WayOut.escape(page)).toBeLessThanOrEqual(2);
        await page.keyboard.press('Escape');
        await page.waitForSelector(WayOut.play);
        // From a conversation: within two. A talk's row by its act (#talk), whatever its words, of a life met by
        // someone plainly talked to: a kin's first row does the boy's led word at one press, and opens no talk.
        await page.locator('[data-choice$="#talk"]:visible, .zx [data-row$="#talk"]').first().click();
        await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect: () => { mode: string } } })
          .kyrieMono.inspect().mode === 'talk');
        expect(await WayOut.escape(page)).toBeLessThanOrEqual(2);
        await page.locator('[data-action="play"], .zx [data-row="play"]').first().click();
        // Its quiet mark, inside the window, at Options' Larger too.
        expect(await WayOut.inside(page)).toBe(true);
        await page.click('[data-control="game-mark"]');
        await page.waitForSelector(WayOut.gamePage);
        await page.locator('[data-action="options"], .zx [data-row="options"]').first().click();
        await page.locator('[data-action="options:page"], .zx [data-row="options:page"]').first().click();
        await page.locator('[data-key="size"][data-id="larger"], .zx [data-row="option:size:larger"]').first().click();
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-action="options:page"], .zx [data-row="options:page"]');
        await page.keyboard.press('Escape');
        await page.waitForSelector(WayOut.gamePage);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        expect(await WayOut.inside(page)).toBe(true);
        // A new life, held: how it begins, asked once, and the life set out on, the page never loaded again.
        await page.click('[data-control="game-mark"]');
        const anew = page.locator('[data-action="anew"], .zx [data-row="anew"]').first();
        await anew.hover(); await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up();
        await page.waitForSelector('[data-action="set-out-now"], .zx [data-row="set-out-now"]');
        await page.locator('[data-action="set-out-now"], .zx [data-row="set-out-now"]').first().click();
        await MonoBrowser.entered(page);
        expect(await page.evaluate(() => (window as unknown as { wayOut?: number }).wayOut)).toBe(1);
        expect(errors).toEqual([]);
        await page.close();
      }, 300000);
    }
  }
});
