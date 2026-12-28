/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { CreationReview } from '../src/creation/creation-review';
import { Presses } from '../src/presentation/press';

// Creation as the owner asked for it (15 November, the playback notes): one press is enough to choose, and the page
// goes on (no Continue, no second click); never more than four cards at once (ancestry and calling page on); no
// stray "Details" button; the sign has its sky. Walked from the title to setting out, at a laptop's size and a
// tablet's.
class Shape {
  // The rows, and not the three large cards one presents by, whose words stand one over another with no mark beside
  // them (OR-13304, test/presenting-cards-browser).
  static rows(page: import('playwright-core').Page) {
    return page.locator('.composed-rows:not(.large-cards) > .composed-row').evaluateAll(es => es.map(e => {
      const r = e.getBoundingClientRect(), mark = e.querySelector('.row-mark')?.getBoundingClientRect();
      const label = e.querySelector('.row-label')?.getBoundingClientRect(), aside = e.querySelector('.row-aside');
      const words = aside?.textContent ? aside.getBoundingClientRect() : undefined;
      return { tall: r.height >= 32, marked: !!mark && mark.height >= 8 && mark.width >= 2,
        apart: !label || !words || words.left - label.right >= 8 };
    }));
  }
  static at(page: import('playwright-core').Page) { return page.getAttribute('.creation', 'data-page'); }
  // On to a step, the first of each step before it held; there, the card turned to (More…) and held.
  static async take(page: import('playwright-core').Page, step: string, id: string) {
    // Past the standing by the hero's card: a commoner takes no heroic calling and is asked none (OR-8850).
    for (let n = 0; n < 8 && await Shape.at(page) !== step; n++) { await Shape.held(page, '[data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0'); }
    for (let n = 0; n < 4 && !await page.locator(`[data-option="${id}"]`).count(); n++) { await page.click('[data-option="more"]'); }
    await Shape.held(page, `[data-option="${id}"]`);
  }
  static async held(page: import('playwright-core').Page, selector: string) {
    const where = await Shape.at(page);
    await MonoDriver.enter(page, selector);
    await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where, { timeout: 5000 });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('creation, composed', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-composed-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1280, 800], [820, 1180]] as const)('at %ix%i: a press chooses and goes on, four cards at most, no Details', async (w, h) => {
    const { page, errors } = await MonoBrowser.page(browser, { width: w, height: h }, { site, query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    const seen: string[] = [], most: number[] = [];
    for (let presses = 0; presses < 12; presses++) {
      const where = await page.getAttribute('.creation', 'data-page') ?? '';
      if (where === 'go') { break; }
      seen.push(where);
      most.push(await page.locator('.composed-rows > [data-option]:not([data-option="more"])').count());
      if (where === 'sign') { expect(await page.locator('.observatory').count()).toBe(1); }
      // Each row its own height, its mark drawn, its words and aside apart (the owner, 16 November: creation's rows had
      // been squashed together, no mark, the aside run into the words, and no spec saw it).
      for (const r of await Shape.rows(page)) { expect(r).toMatchObject({ tall: true, marked: true, apart: true }); }
      expect(await page.locator('button:has-text("Details"), button:has-text("Continue")').count()).toBe(0);
      await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where, { timeout: 5000 });
    }
    expect(seen.length).toBeGreaterThan(4);
    expect(seen.length).toBeLessThanOrEqual(10);
    expect(Math.max(...most)).toBeLessThanOrEqual(4);
    expect(await page.locator('button:has-text("Details")').count()).toBe(0);
    // Set out by a press and a second press, for one who cannot hold: taken, it stays lit and says so until the life's
    // first page (OR-10027: the careful reader's second run, P16-18, saw its words go blank, which read as undone).
    const go = '[data-option="set-out"]';
    await page.click(go);
    await page.waitForFunction(([s, w]) => document.querySelector(s!)?.textContent?.includes(w!), [go, Presses.armed]);
    await page.click(go);
    await page.waitForSelector(`${go}[data-taken][data-committed]`, { timeout: 5000 });
    expect(await page.locator(go).innerText()).toContain(CreationReview.setting);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 90000 });
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);

  // The first spells given, and changed from the life made (DR-383, OR-10937): an elf evoker passes no page of spells;
  // setting out shows the three and the row that opens the choice, whole in view on a laptop and on a phone; one of
  // them pressed asks what in its place, four rows at most, one held is learnt, and the life made shows it.
  it.each([[1366, 650], [390, 844]] as const)('at %ix%i: a mage sets out with three spells, and changes one', async (w, h) => {
    const { page, errors } = await MonoBrowser.page(browser, { width: w, height: h }, { site, query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await Shape.take(page, 'calling', 'mage');
    await Shape.take(page, 'specialty', 'evoker');
    const passed: string[] = [];
    for (let n = 0; n < 12 && await page.locator('.composed-go').count() === 0; n++) {
      passed.push(await Shape.at(page) ?? 'go');
      await Shape.held(page, '[data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0');
    }
    expect(passed).not.toContain('learn');
    const shown = () => page.locator('.hero-known [data-spell]').evaluateAll(es => es.map(e => e.getAttribute('data-spell')!));
    await page.waitForSelector('.hero-known [data-spell]');
    const before = await shown(), row = page.locator('[data-option="learn"]');
    expect(await row.evaluate(e => {
      const r = e.getBoundingClientRect();
      return r.bottom <= innerHeight && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('[data-option]') === e;
    })).toBe(true);
    await row.click();
    await page.waitForSelector('.creation[data-page="learn"]');
    const rows = () => page.locator('.composed-rows [data-option]').evaluateAll(es => es.map(e => e.getAttribute('data-option')!));
    expect(await rows()).toEqual([...before.slice(0, 3), 'kept']);
    await page.click(`[data-option="${before[0]}"]`);
    await page.waitForSelector('.creation[data-page="instead"]');
    const offered = await rows();
    expect([offered.length, offered.at(-1)]).toEqual([4, 'more']);
    await MonoDriver.enter(page, `[data-option="${offered[0]}"]`);
    await page.waitForSelector('.creation[data-page="learn"]');
    await page.click('[data-option="kept"]');
    await page.waitForSelector(`.hero-known [data-spell="${offered[0]}"]`);
    expect(await shown()).not.toContain(before[0]);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
