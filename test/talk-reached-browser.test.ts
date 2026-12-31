/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { Page } from 'playwright-core';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// Talk is reached from the resting scene by pointer and by key, at a desk and on a phone, with the lenses folded
// behind their diamond (OR-1084), a row of the menu (OR-13798), which refuses presses until it is taken up. A
// builder's walk had timed out on a talk row after Rail.open (26 November); the walk below found every way through,
// and Rail.open now leaves a lens already open as it is, a second press on its mark having put it away. Who is shown
// on the painting stands clear of the place's name, its hour and the purse (at 390 the likeness had been drawn over
// the purse: nothing floats over text). A talk led for a word says the word at the same press (OR-2324): where that
// word ends the talk (a1's boy held for the keeper), the talk was reached all the same, its own act committed first
// (the receipts' acts), and the page is back at the place.
describe.skipIf(!process.env.KYRIE_BROWSER)('talk, from the resting scene', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-talk-reached-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  const talkRow = '[data-choice$="#talk"]';
  // Where the press went: the talk open, or the talk opened and its led word said in it, which ended it.
  const reached = async (page: Page, mode: string) => {
    type Receipt = { id: string; act?: { declaration: string } };
    const acts = await page.evaluate(async () => ((await (window as unknown as { kyrieMono: {
      receipts(): Promise<Receipt[]> } }).kyrieMono.receipts()) ?? []).map(r => r.act?.declaration ?? r.id));
    const said = acts.indexOf('talk_to');
    return mode === 'talk' || (said >= 0 && said < acts.length - 1) ? 'talk' : `${mode} ${acts.join(', ')}`;
  };
  // earned: the lenses taken up as a find earns them (OR-1245: there are none on the rail until then, the one menu
  // alone), for the ways that go through them.
  const begun = async (width: number, height: number, touch: boolean, earned = false) => {
    const opened = await MonoBrowser.page(browser, { width, height }, { site, pointer: touch, query: '?world=a1&origin=lost' });
    await opened.page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(opened.page); await opened.driver.settle();
    if (earned) { await Rail.earn(opened.page); }
    return opened;
  };
  for (const [width, height, touch] of [[1280, 800, false], [390, 844, true]] as const) {
    it(`by the rail's talk lens and a likeness at ${width}`, async () => {
      const { page, driver, errors } = await begun(width, height, touch, true);
      await Rail.aside(page, true, touch);
      expect(await page.locator(Rail.folded).count()).toBe(1);
      // Folded, the talk mark is not to be pressed unseen.
      expect(await page.locator('.rail-mark.opens-talk').isVisible()).toBe(false);
      await Rail.aside(page, false, touch);
      await Rail.open(page, 'talk'); await driver.settle();
      await Rail.open(page, 'talk'); await driver.settle();
      expect(await page.locator(Rail.on('talk')).count()).toBe(1);
      // Escape puts the lens away, the party's aside left folded (OR-7131); the lens is there to be taken up again.
      if (!touch) {
        await page.keyboard.press('Escape'); await driver.settle();
        expect(await page.locator(Rail.on('talk')).count()).toBe(0);
        expect(await page.locator('.aside').count()).toBe(0);
        await Rail.open(page, 'talk'); await driver.settle();
      }
      const likeness = page.locator(`.surface .portraits ${talkRow}`).first();
      // Clear of the pane its name and its rows stand in: over it on a phone, beside it at a desk.
      const [face, pane] = await Promise.all([likeness.boundingBox(), page.locator('.world-body > .focus').boundingBox()]);
      expect(face!.y + face!.height <= pane!.y + 1 || face!.x + face!.width <= pane!.x + 1).toBe(true);
      if (touch) { await likeness.tap(); } else { await likeness.click(); }
      await driver.settle();
      expect(await reached(page, (await driver.inspect()).mode)).toBe('talk');
      expect(errors).toEqual([]);
    }, 120000);
    it(`by the menu's row, by its number, and by the arrows at ${width}`, async () => {
      for (const how of ['row', 'number', 'arrows'] as const) {
        const { page, driver } = await begun(width, height, touch);
        const row = page.locator(`ol.led > li:has(${talkRow})`).first();
        if (how === 'row') { await page.locator(`ol.led ${talkRow}`).first().click(); }
        if (how === 'number') { await page.keyboard.press((await row.getAttribute('data-promoted'))!); }
        if (how === 'arrows') {
          for (let i = 0; i < 6 && !await page.locator(`ol.led ${talkRow}[aria-current="true"]`).count(); i++) {
            await page.keyboard.press('ArrowDown'); await driver.settle();
          }
          await page.keyboard.press('Enter');
        }
        await driver.settle();
        expect(`${how}: ${await reached(page, (await driver.inspect()).mode)}`).toBe(`${how}: talk`);
        await page.close();
      }
    }, 180000);
    it(`F takes the lenses up from the keys at ${width}`, async () => {
      const { page, driver } = await begun(width, height, touch, true);
      await page.keyboard.press('f'); await driver.settle();
      expect(await page.locator('.aside .scene-rail.unfolded .opens-talk').isVisible()).toBe(true);
      await page.close();
    }, 120000);
  }
});
