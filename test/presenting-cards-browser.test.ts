/// <reference lib="dom" />
// How one presents, asked by three large cards and little else (the owner, 28 December; OR-13304): the question, the
// cards and one small arrow are all the page shows, at 1280 and at 390; the arrow unfolds the rest and folds it again
// with nothing moved, by the mouse, a finger or the keys; and the one sky stands behind the step after it, the canvas
// it was (OR-13303). Opt in with KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

class Cards {
  static readonly fold = '[data-action="step-fold"]';
  // Every word and control in sight, but the game's own mark at the corner.
  static shown(page: Page): Promise<{ words: string; pressed: string[]; cards: number[][] }> {
    return page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('.creation button')].filter(e => e.offsetParent);
      return { words: document.querySelector<HTMLElement>('.creation')!.innerText.replace(/\s+/g, ' ').trim(),
        pressed: all.map(e => e.dataset.option ?? e.dataset.action ?? e.className),
        cards: all.filter(e => e.dataset.option).map(e => {
          const r = e.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height].map(Math.round);
        }) };
    });
  }
  static async at(page: Page, step: string) {
    await page.waitForFunction(s => document.querySelector('.creation')?.getAttribute('data-page') === s, step,
      { timeout: 60000 });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('how one presents, by three large cards', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-presenting-'));
    await SiteBuild.site(site, {}); browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);

  it.each([[1280, 800, 'pointer'], [1280, 800, 'keys'], [390, 844, 'touch']] as const)(
    'at %i by %i, by %s', async (width, height, by) => {
      const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, pointer: by === 'touch',
        query: '?world=kite' });
      await page.waitForSelector('.creation[data-page="presenting"]', { timeout: 120000 });
      const plain = await Cards.shown(page);
      expect(plain.words).toBe('How do you present? A woman she, her A man he, him Neither they, them');
      expect(plain.pressed).toEqual(['she', 'he', 'they', 'step-fold']);
      // Large: between them they have the width of the page's safe zone, or, one over another, each has all of it.
      for (const [x, y, w, h] of plain.cards) {
        expect(w! > width * .24 && h! > 130 && x! >= 0 && y! + h! < height).toBe(true);
        expect(by === 'touch' ? w! > width * .75 : h! > 350).toBe(true);
      }
      // The arrow: one press of it unfolds the rest, nothing moved; the keys come to it past the last card.
      const press = async () => {
        if (by === 'keys') { await page.keyboard.press('Enter'); }
        else if (by === 'touch') { await page.tap(Cards.fold); } else { await page.click(Cards.fold); }
      };
      if (by === 'keys') {
        for (let n = 0; n < 5 && !await page.evaluate(s => document.activeElement?.matches(s), Cards.fold); n++) {
          await page.keyboard.press('ArrowDown');
        }
      }
      await press();
      await page.waitForSelector('[data-action="start"]', { timeout: 5000 });
      const whole = await Cards.shown(page);
      expect(whole.cards).toEqual(plain.cards);
      expect(whole.words).toContain('Set out now');
      await press();
      await page.waitForSelector('[data-action="start"]', { state: 'detached', timeout: 5000 });
      expect(await Cards.shown(page)).toEqual(plain);
      // A card is taken at one press, and the step after it has the sky this one had.
      await page.evaluate(() => { document.querySelector<HTMLElement>('.night canvas')!.dataset.was = 'here'; });
      if (by === 'keys') { await page.keyboard.press('1'); }
      else if (by === 'touch') { await page.tap('[data-option="she"]'); } else { await page.click('[data-option="she"]'); }
      await Cards.at(page, 'sign');
      expect(await page.locator('.night canvas[data-was="here"]').count()).toBe(1);
      expect(await page.locator('.creation [data-action="start"]').count()).toBe(1);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
});
