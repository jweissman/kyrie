/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';

// Low Water as a player meets it in the page, at a desk and on a phone: the title page offers it; Isaura waits at the
// head of the Stair and comes along; the Channel is gauged with her rod and her tally told on the way; and the Dyers'
// Basin's gauge-posts say what the water does as the gate is wound. Opt in with KYRIE_BROWSER=1.
class Page_ {
  static text(page: Page) { return page.evaluate(() => document.body.innerText); }
  static async act(d: MonoDriver, ...labels: string[]) {
    for (const label of labels) {
      for (const part of label.split(' › ')) {
        const re = new RegExp(part, 'i');
        await d.pick(c => re.test(c.label), part);
      }
    }
  }
  // The words of the row a player would press are seen inside it, and any glyph beside them is drawn small
  // (OR-148: the companion's glyph, unsized in a talk's reply, pushed "join the company" out of its row).
  static seen(page: Page, words: string) {
    return page.evaluate((w) => {
      const rows = [...document.querySelectorAll('button, a, [data-choice], [data-act]')] as HTMLElement[];
      const row = rows.reverse().find(e => new RegExp(w, 'i').test(e.textContent ?? ''));
      if (!row) { return 'no row'; }
      const box = row.getBoundingClientRect(), range = document.createRange();
      range.selectNodeContents(row);
      const inside = [...range.getClientRects()].filter(r => r.width > 0).every(r => r.left >= box.left - 1
        && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1);
      const glyphs = [...row.querySelectorAll('svg')].every(g => g.getBoundingClientRect().width <= 48);
      return inside && glyphs && row.innerText.trim() ? 'seen' : `unseen: ${row.innerText.trim()}`;
    }, words);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('Low Water in the browser', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-ammerlin-'));
    await SiteBuild.site(site);
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1440, 900, false], [390, 844, true]] as const)('at %ix%i', async (width, height, pointer) => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width, height },
      { site, pointer, query: '?campaign=low-water' });
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    // The Rim at rest is told in its first three sentences. The rest of its telling had been the Look lens's (L,
    // OR-71), gone with the one menu (OR-1492), and no other look tells it, nor the Story (OR-2820, wanted lower: a
    // place's telling held back at a glance is there to be read).
    await d.enter();
    // The talk the four lead with asks its led question in the one press (OR-1451): her "waiting for you" is asked as
    // she is turned to, and her answer owes the rest.
    await Page_.act(d, '^To the head of the Stair', '^Talk to Isaura');
    expect(await Page_.seen(page, 'join the company')).toBe('seen');
    await Page_.act(d, 'join the company');
    await d.away();
    // The channel head's gauging is done, and the company is at the place again with Isaura to hand: no page of the
    // thing's is left open to go back from (the owner's corn-store notes, 11 November: concrete acts drawn out of what
    // only gathered them).
    await Page_.act(d, '^To the Rim Gauge', 'the channel head$', 'Gauge the Fulling', '^Talk to Isaura', 'what is troubling');
    // Her turn is three sentences, and the rest is hers to say when asked to go on (SpeechOwed, OR-2103).
    for (let i = 0; i < 3 && !(await Page_.text(page)).includes('Forty ells a day'); i++) { await Page_.act(d, 'to go on$'); }
    expect(await Page_.text(page)).toContain('Forty ells a day');
    await d.away();
    await Page_.act(d, '^To the head of the Stair', '^To Measures Square', "^To the Dyers' Walk", "^To the edge of the Dyers' Basin",
      'the sump gate$', '^Wind the sump gate up');
    expect(await Page_.text(page)).toMatch(/basin.s gauge-post stands at [0-3], the Sump.s at [0-3]\./);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
