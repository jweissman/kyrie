/// <reference lib="dom" />
// The way out of play, in the browser (the owner, 29 November, night, OR-4480: "I got pretty frustrated not being able
// to find the options page or 'start a new life' for a character; resorted to hard-refresh which we really don't want
// to train people to do"), in both clients, mono and the Spectrum, at a desk's 1366 by 650 and a phone's 390 by 844:
// from a place and from a conversation, Escape unfolds the party's aside (DR-382, the game's own rows at its foot)
// within two presses, and play is where it was; its mark unfolds it and puts it away, stands inside the window at
// Options' Larger and has no word on it; beside the scene on a desk, its rows still pressed, and over it on a phone;
// A new life, held, begins a new life with no reload of the page.
// The headless pins are test/features/interface/way-out.pin. Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';

class WayOut {
  static readonly aside = '.aside [data-action="anew"]';
  static readonly play = '[data-mode="explore"], [data-mode="prologue"], .zx[data-template="scene"]';
  // Escape pressed until the aside is unfolded, at most twice: how many it took.
  static async escape(page: Page): Promise<number> {
    for (let n = 1; n <= 2; n++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      if (await page.locator(WayOut.aside).count()) { return n; }
    }
    return 3;
  }
  static async begun(page: Page, spectrum: boolean) {
    if (spectrum) {
      // A mark of the console's edge there, no row of the page (OR-8548).
      await page.waitForSelector('.zx [data-action="set-out-now"]', { timeout: 120000 });
      await page.click('.zx [data-action="set-out-now"]');
    } else {
      await page.waitForSelector('[data-action="start"]', { timeout: 120000 });
      await page.click('[data-action="start"]');
    }
    await page.waitForFunction(() => ['explore', 'prologue'].includes((window as unknown as {
      kyrieMono: { inspect: () => { mode: string } } }).kyrieMono.inspect().mode), undefined, { timeout: 120000 });
  }
  // How the aside stands: over the page, or beside it, the page's width what is left; and play going on under it.
  static stands(page: Page): Promise<{ aside?: string; wide: number; left: number; mode: string }> {
    return page.evaluate(() => {
      const scene = document.querySelector('.shell, .zx-app')!.getBoundingClientRect();
      const aside = document.querySelector('.aside')!.getBoundingClientRect();
      return { aside: document.documentElement.dataset.aside, wide: aside.width, left: aside.left - scene.right,
        mode: (window as unknown as { kyrieMono: { inspect: () => { mode: string } } }).kyrieMono.inspect().mode };
    });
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
        const stands = await WayOut.stands(page);
        expect(['explore', 'prologue']).toContain(stands.mode);
        if (size.width > 1000) { expect([stands.aside, Math.round(stands.left)]).toEqual(['beside', 0]); }
        else { expect([stands.aside, Math.round(stands.wide)]).toEqual(['over', size.width]); }
        await page.keyboard.press('Escape');
        await page.waitForSelector('.aside', { state: 'detached' });
        await page.waitForSelector(WayOut.play);
        // From a conversation: within two. A talk's row by its act (#talk), whatever its words, of a life met by
        // someone plainly talked to: a kin's first row does the boy's led word at one press, and opens no talk.
        await page.locator('[data-choice$="#talk"]:visible, .zx [data-row$="#talk"]').first().click();
        await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect: () => { mode: string } } })
          .kyrieMono.inspect().mode === 'talk');
        expect(await WayOut.escape(page)).toBeLessThanOrEqual(2);
        await Rail.aside(page, false);
        // Its mark, inside the window, with no word on it, at Options' Larger too.
        expect(await WayOut.inside(page)).toBe(true);
        expect((await page.innerText(Rail.mark)).trim()).toBe('');
        await Rail.aside(page, true);
        await page.locator('[data-action="options"], .zx [data-row="options"]').first().click();
        for (const at of ['options:settings', 'options:page']) {
          await page.locator(`[data-action="${at}"], .zx [data-row="${at}"]`).first().click();
        }
        await page.locator('[data-key="size"][data-id="larger"], .zx [data-row="option:size:larger"]').first().click();
        await page.keyboard.press('Escape');
        // From the part to the settings, to Options, and back in play, the aside as it was left.
        for (const at of ['options:page', 'options:settings']) {
          await page.waitForSelector(`[data-action="${at}"], .zx [data-row="${at}"]`);
          await page.keyboard.press('Escape');
        }
        await page.waitForSelector('.aside');
        await Rail.aside(page, false);
        expect(await WayOut.inside(page)).toBe(true);
        // A new life, held: how it begins, asked once, and the life set out on, the page never loaded again.
        await Rail.aside(page, true);
        const anew = page.locator(WayOut.aside).first();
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
