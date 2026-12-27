/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { Likeness } from '../src/paintings/likeness';

// How you present and your name, as creation asks them (the owner, 2026-10-30 and 17 November; PA-03, PA-04): a woman,
// a man or neither, each with the words the world will speak of you in; then a hand of up to six of your people's
// names for how you present, as one list, two to a line, Roll again dealing names all new, and a field to write your
// own. A name taken from the list goes on; one written goes on by Enter. Set out as a man, your
// portrait is a man's. At a tablet's size and a phone's, nothing wider than the screen.
class Naming {
  static at(page: Page) { return page.getAttribute('.creation', 'data-page'); }
  static async to(page: Page, step: string) {
    await page.waitForFunction(s => document.querySelector('.creation')?.getAttribute('data-page') === s, step,
      { timeout: 15000 });
  }
  static names(page: Page) {
    return page.locator('.composed-list [data-option] .row-label').allTextContents().then(t => t.map(x => x.trim()));
  }
  // To how you present, holding each step's first option on the way.
  static async presenting(page: Page) { await Naming.on(page, 'presenting'); }
  // To a step by its id, holding each step's first option on the way: steps are found by what they are, never by
  // their order (how one presents was moved to second, CR-03, the owner, 19 November).
  static async on(page: Page, step: string) {
    for (let i = 0; i < 10 && await Naming.at(page) !== step; i++) {
      const was = await Naming.at(page);
      // Past the standing by the hero's card: a commoner is asked no calling (OR-8850).
      await MonoDriver.enter(page, '.composed-rows [data-option]:not([data-option="commoner"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, was,
        { timeout: 5000 });
    }
  }
  // Back to a step by its id, a step at a time.
  static async back(page: Page, step: string) {
    for (let i = 0; i < 10 && await Naming.at(page) !== step; i++) {
      const was = await Naming.at(page);
      // Out of the field a name is written in first: there Escape only lets go of the field.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.keyboard.press('Escape');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, was,
        { timeout: 5000 });
    }
  }
  // Presenting as one, and the hand of names that comes of it.
  static async as(page: Page, id: string): Promise<string[]> {
    await MonoDriver.enter(page, `[data-option="${id}"]`);
    await Naming.on(page, 'name');
    await page.waitForTimeout(300);
    return Naming.names(page);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the name and how you present', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-naming-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1180, 820], [390, 844]])('at %i by %i offers names to roll on as you present', async (width, height) => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width, height }, { site, pointer: width < 900,
      query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await Naming.presenting(page);
    expect(await page.locator('.composed-rows [data-option] .row-aside').allTextContents())
      .toEqual(['she, her', 'he, him', 'they, them']);
    const hers = await Naming.as(page, 'she');
    await Naming.back(page, 'presenting');
    const his = await Naming.as(page, 'he');
    for (const names of [hers, his]) { expect(names.length >= 3 && names.length <= 6).toBe(true); }
    expect(his.filter(n => hers.includes(n))).toEqual([]);
    // Roll again: names all new.
    await page.click('.composed-row:has-text("Roll again")');
    await page.waitForFunction(was => [...document.querySelectorAll('.composed-list [data-option]')]
      .map(o => o.getAttribute('data-option')).join('|') !== was, his.join('|'), { timeout: 5000 });
    const again = await Naming.names(page);
    expect([again.length >= 3, again.filter(n => his.includes(n))]).toEqual([true, []]);
    // Written, by Enter, and gone on from.
    await page.fill('[data-field="name"]', 'Halloran');
    await page.keyboard.press('Enter');
    await Naming.to(page, 'perk');
    // The perk, asked last (OR-153): its first, and setting out.
    await Naming.on(page, 'go');
    // The page's step comes a moment before its words on a loaded runner (the full run, 19 Nov).
    await page.waitForFunction(() => document.querySelector('.hero-name')?.textContent === 'Halloran', null,
      { timeout: 10000 }).catch(() => undefined);
    expect(await page.textContent('.hero-name')).toBe('Halloran');
    // Back, and one of the list taken instead.
    await Naming.back(page, 'name');
    // The second name, read from its row as it is drawn (the list is drawn again as it comes: a label read after a
    // count had found none, CI, 19 Nov).
    const chosen = String(await (await page.waitForFunction(() =>
      document.querySelectorAll('.composed-list [data-option]')[1]?.getAttribute('data-option') || false)).jsonValue());
    await MonoDriver.enter(page, `.composed-list [data-option="${chosen}"]`);
    await Naming.on(page, 'go');
    await page.waitForFunction(n => document.querySelector('.hero-name')?.textContent === n, chosen, { timeout: 10000 })
      .catch(() => undefined);
    expect(await page.textContent('.hero-name')).toBe(chosen);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await MonoDriver.enter(page, '[data-option="set-out"]');
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await d.mode('c');
    // Called, where the world places them in a family, as it is (PA-03: Bartle of the Sedges).
    expect(await page.textContent('.character h2.who')).toMatch(new RegExp(`^${chosen}( |$)`));
    // A man's portrait: one of the owner's sitters (DR-487), a man.
    const sat = /^paintings\/(sitting-[a-z-]+)\.webp$/.exec(await page.getAttribute('.character .head-of .sat', 'src') ?? '');
    expect(Likeness.sitter(sat?.[1] ?? '')?.sex).toBe('man');
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
  // A sign drawn up by the keys resting on it, and the page gone on: come back to the sky, the wheel is whole and one
  // Escape goes back a step (OR-874: the sign had stayed drawn up, its rest's timer running on after the page went
  // on, and the first Escape only let it go; this spec's back over the sky had been red one run in three).
  it('comes back to the sky whole, and goes back from it at one Escape', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1180, height: 820 }, { site, pointer: false,
      query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await Naming.on(page, 'sign');
    await page.keyboard.press('ArrowDown');
    await page.waitForSelector('.observatory.zoomed', { timeout: 5000 });
    await Naming.on(page, 'calling');
    await Naming.back(page, 'sign');
    await page.waitForTimeout(800);
    expect(await page.locator('.observatory.zoomed').count()).toBe(0);
    await Naming.back(page, 'presenting');
    expect(errors).toEqual([]);
    await page.close();
  }, 120000);
});
