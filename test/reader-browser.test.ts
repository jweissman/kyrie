/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';

// The reader as a player meets it: an answer the moment the company sets out, what someone says told once and where
// they say it, a page that stays put while the pointer moves, keys that do what they say, a map that shows where the
// company is, a fight that says what each foe means to do and tells each exchange in words, what is asked for opening
// in place of what is here, nothing wider than the screen, a game that survives a reload, and nothing the engine says
// to its authors. Opt in with KYRIE_BROWSER=1.
class Reading {
  static text(page: Page) { return page.evaluate(() => document.body.innerText); }
  static count(text: string, phrase: string) { return text.split(phrase).length - 1; }
  // How many times the story changes while the pointer moves over every choice in turn.
  static hover(page: Page) {
    return page.evaluate(async () => {
      let changes = 0;
      const watch = new MutationObserver(m => { changes += m.length; });
      watch.observe(document.querySelector('#page')!, { childList: true, subtree: true, characterData: true, attributes: true });
      for (const b of Array.from(document.querySelectorAll<HTMLElement>('[data-action="choice"]'))) {
        b.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
        await new Promise(r => setTimeout(r, 15));
      }
      watch.disconnect();
      return changes;
    });
  }
  // Whether the last of the company is seen whole above the hand of cards, without scrolling.
  static whole(page: Page) {
    return page.evaluate(() => {
      const sides = document.querySelector('.fight .sides')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.ours .fighter')).pop()!.getBoundingClientRect().bottom <= sides.bottom;
    });
  }
  static async fight(d: MonoDriver) {
    for (let i = 0; i < 6 && (await d.inspect()).mode !== 'combat'; i++) {
      await d.pick(c => c.label.startsWith('Attack'), 'attack');
    }
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the reader', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-reader-'));
    await SiteBuild.site(site, { fixtures: true });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1440, 900, false], [390, 844, true]] as const)('at %ix%i: reads, answers and keeps still', async (width, height,
    pointer) => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width, height },
      { site, pointer, query: '?campaign=test/fixtures/march/serewater-march.campaign.json' });
    await page.waitForSelector('[data-action="start"]');
    // Setting out is answered at once, before the world is built.
    await page.click('[data-action="start"]');
    expect(await page.waitForSelector('[data-mode="loading"]', { timeout: 150 })).toBeTruthy();
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    expect(await page.textContent('[data-id="place"]')).toBe('Reedwake quay');
    // The company's portraits are for their cards in a fight, their pages and their mark on the map, never what is
    // told (OWN-29).
    expect(await page.locator('img[src*="paintings/pcs/"]:not(.board-surface *)').count()).toBe(0);
    // Told once, and the story does not move while the pointer does.
    await d.do('relative', 'Ask what is wrong');
    const told = await Reading.text(page);
    expect(Reading.count(told, 'Pell went up to Censer Hill')).toBe(1);
    expect(await Reading.hover(page)).toBe(0);
    if (!pointer) {
      // The keys: an arrow moves the highlight and nothing else; a digit does the choice at once.
      const before = (await d.inspect()).selected;
      await d.key('ArrowDown');
      expect((await d.inspect()).selected).not.toBe(before);
      expect(await Reading.hover(page)).toBe(0);
    }
    // Something done from the pack in the middle of a conversation is not said in it: the follow-up review tended a
    // wound from the pack and was put back in the creditor's dialogue with the bandaging told there.
    expect((await d.inspect()).mode).toBe('talk');
    // The pack is on the character's page, the first of the company's (OR-1492): Elen's candle lit from it.
    await d.mode('i');
    // Lit there, the page stays on the character's (a book's page is put away by the player), the talk left.
    await d.choose('A candle', 'Light');
    expect([(await d.inspect()).mode, (await d.inspect()).talk]).toEqual(['party', []]);
    await d.back();
    expect((await d.inspect()).mode).toBe('explore');
    // Across country to the causeway; the map shows where the company is.
    await d.go('causeway');
    expect((await d.inspect()).place?.id).toBe('march__causeway');
    // Come into open country, the map is up (else M raises it): the one map, where the company is said on its card.
    if (!await page.locator('.world-page.scale-board').count()) { await d.mode('m'); }
    await page.waitForSelector('.world-page.scale-board .hex-card[data-id="march__causeway"]', { timeout: 120000 });
    expect(await page.locator('.world-page.scale-board .board-surface').count()).toBe(1);
    // A fight: each foe and what it means to do; each exchange in words, the dice kept back.
    await Reading.fight(d);
    expect((await d.inspect()).mode).toBe('combat');
    expect(await page.locator('.foes .intent').count()).toBeGreaterThan(0);
    // Each of the company by their portrait at the card's left, a true circle (OR-504, the owner's playtest of 24
    // November; it had been the card's whole height and a quarter of its width, the owner's 30 October), inside the
    // card; a foe with a painting (a beast) never laid over its words (the owner, 6 November).
    const panel = (side: string) => page.locator(`.${side} .fighter .face`).evaluateAll(faces => faces.map(f => {
      const p = f.getBoundingClientRect(), card = f.parentElement!.getBoundingClientRect();
      const name = f.parentElement!.querySelector('.n')?.getBoundingClientRect();
      const round = Math.abs(p.width - p.height) <= 1 && p.top >= card.top && p.bottom <= card.bottom + 0.5;
      return [round, !name || p.right <= name.left + 0.5 || p.bottom <= name.top + 0.5];
    }));
    const ours = await page.locator('.ours .fighter .face').evaluateAll(faces => faces.map(f => !!f.querySelector('img')));
    expect([ours, await panel('ours')]).toEqual([Array(3).fill(true), Array(3).fill([true, true])]);
    // A foe's likeness is a plate on its card, never an oval (OR-1493): never over its words.
    expect((await panel('foes')).every(([, clear]) => clear)).toBe(true);
    // The company seen whole above the hand, each face with its card, on a phone and on a small laptop (at 1180 by 820
    // the third of three had been cut at the mouth).
    const seen = [await Reading.whole(page)];
    if (!pointer) {
      await page.setViewportSize({ width: 1180, height: 820 });
      seen.push(await Reading.whole(page));
      await page.setViewportSize({ width, height });
    }
    expect(seen).toEqual(pointer ? [true] : [true, true]);
    await d.fight();
    const fought = await Reading.text(page);
    // Those the fight left dead are told dead, and not offered as a danger (play 9: dead spiders under "Danger").
    if (/\b(lies|lie) dead\b/.test(fought)) { expect(await page.locator('.threat').count()).toBe(0); }
    for (const shop of ['rolled', 'THAC0', 'needed', 'The order:', 'journal keeps every one', 'Learned:']) {
      expect([shop, fought.includes(shop)]).toEqual([shop, false]);
    }
    // What is asked for opens over the right-hand page, and Esc closes it.
    await d.mode('c');
    expect(await page.locator('.sheet.view-company .character h2.who:visible').count()).toBe(1);
    // The sheet at a glance (OWN-03, and the owner's 5 November: the qualities at the top): six qualities, each by its
    // name and its score, as the folio sets them (OR-307); no hover text over them (the owner, 18 November, OR-79).
    const strength = page.locator('.character .values > div').first();
    expect(await page.locator('.character .values > div').count()).toBe(6);
    expect(await strength.getAttribute('title')).toBeNull();
    // A caster's row shows the caster's sheet as it opens what they can do (it left the first member's showing).
    await d.pick(c => c.label === 'Dori', 'Dori');
    expect(await page.textContent('.sheet.view-company .character h2.who')).toContain('Dori');
    await d.mode('j');
    expect(await page.locator('.sheet.view-journal:visible').count()).toBe(1);
    await page.keyboard.press('Escape');
    expect(await page.locator('.sheet').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // A reload carries on where the company stands.
    const [place, clock] = [(await d.inspect()).place?.id, await page.textContent('[data-id="clock"] .at')];
    await page.reload();
    await d.click('[data-action="continue"]');
    await page.waitForSelector('[data-mode="explore"]');
    expect([(await d.inspect()).place?.id, await page.textContent('[data-id="clock"] .at')]).toEqual([place, clock]);
    // Taken up again, the hour is news, and said (the doctrine: said where it is news, not under every act).
    expect(await page.locator('[data-id="clock"] .hour:not(.stale)').count()).toBe(1);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
  it('keeps the options chosen from the title: the letters and the dice (the page is always paper)', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, pointer: false, query: '' });
    await page.waitForSelector('[data-action="options"]');
    await page.click('[data-action="options"]');
    await page.waitForSelector('[data-mode="options"]');
    for (const [key, id] of [['size', 'larger'], ['rolls', 'hidden']]) {
      await page.click(`[data-action="option"][data-key="${key}"][data-id="${id}"]`);
    }
    const worn = () => page.evaluate(() => ({ ...document.documentElement.dataset }));
    expect(await worn()).toEqual({ size: 'larger', rolls: 'hidden' });
    await page.reload();
    await page.waitForSelector('[data-action="begin"]');
    expect(await worn()).toEqual({ size: 'larger', rolls: 'hidden' });
    expect(errors).toEqual([]);
    await page.close();
  }, 120000);
});
