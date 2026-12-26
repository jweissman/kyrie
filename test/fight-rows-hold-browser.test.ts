/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SheetTurn } from '../scripts/contact-sheet-turn';

// The hand's rows never move once placed (the owner's playtest, 5 December: "menu action items kept getting pushed
// down by question text ('who do you strike?') … at the very least menu action items need to never move once their
// position in a layout is determined"). Ulf alone against the hall of the bones' banshees (SheetTurn's save), at a
// desk's 1280 by 800 and a phone's 390 by 844: from choosing an act, to choosing whom, Not now, through the rounds to
// the fight's turn said over the rows, and aiming again under it, the first row's top and each row's slot stay fixed.
// It had moved 72 px on a desk and 108 on a phone as the turn's words came, and 16 on a phone as whom was asked.
const slots = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll('.fight .hand-menu > button')].map(b => Math.round(b.getBoundingClientRect().top)));

describe.skipIf(!process.env.KYRIE_BROWSER)('the fight\'s rows hold still', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-rows-hold-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  const held = async (width: number, height: number, by: 'rounds' | 'time') => {
    const text = await (SheetTurn as unknown as { save(): Promise<string> }).save();
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '' });
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await d.settle();
    await d.pick(c => /^light:.*candle/.test(c.id), 'a candle');
    await page.waitForSelector('.fight .hand-menu > button', { timeout: 30000 });
    await d.engage(by);
    const seen: [string, number[]][] = [];
    const read = async (state: string) => {
      await d.settle(); await page.waitForTimeout(600); seen.push([state, await slots(page)]);
    };
    await read('first');
    await page.click('.fight .hand-menu [data-action="attack"]'); await read('whom');
    expect(await page.locator('.fight .hand-say').count()).toBe(0);
    await d.key('Escape'); await read('not now');
    for (let i = 0; i < 40 && !await page.locator('[data-region="grind"]').count(); i++) {
      if (!await page.locator('.fight').count()) { break; }
      await d.key('t'); await d.settle();
    }
    expect(await page.locator('[data-region="grind"]').count()).toBe(1);
    await read('the turn said');
    await page.click('.fight .hand-menu [data-action="attack"]'); await read('whom, under the turn');
    const top = seen[0]![1][0]!;
    const moved = seen.flatMap(([state, rows]) => rows.flatMap((y, i) => {
      const slot = top + i * (seen[0]![1][1]! - top);
      return Math.abs(y - slot) > 1 ? [`${state}: row ${i} at ${y}, its slot ${slot}`] : [];
    }));
    expect(moved).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  };
  it.each([[1280, 800], [390, 844]] as const)('at %ix%i, from an act to whom to the fight\'s turn',
    (width, height) => held(width, height, 'rounds'), 300000);
  // Active time lays the same hand out in rows of its own (DR-441).
  it.each([[1280, 800], [390, 844]] as const)('at %ix%i in active time, from an act to whom to the fight\'s turn',
    (width, height) => held(width, height, 'time'), 300000);
});
