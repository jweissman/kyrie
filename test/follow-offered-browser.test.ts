/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoInspection } from './support/mono-driver';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// One action grammar (the owner, 15 November: a stray "Follow this" sent the player to the roadmap, and nothing at the
// end of it said what to do): an aim held and not followed is offered as an act among the four, never as a button of
// its own in the prose; chosen, the aim's next step is gold and stays so, and the offer is gone. Since the villages
// (DR-510) a life's first row is the way out that takes its aim up as it is gone by (HeldWay: "Set out to look for
// your father"), so the offer is read as the engine says it (the act that takes one up), whichever row draws it.
class Journey {
  // The row that takes the aim up, as the page draws it, and the aims followed.
  static async offer(page: Page) {
    const id = await page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): MonoInspection } }).kyrieMono
      .inspect().glance?.acts.find(a => a.takes)?.choice);
    return page.locator(id ? `li [data-choice="${id}"]` : '[data-choice^="follow:"]');
  }
  static followed(page: Page): Promise<number> {
    return page.evaluate(() => ((window as unknown as { kyrieMono: { inspect(): MonoInspection } }).kyrieMono
      .inspect().aims ?? []).filter(a => a.followed).length);
  }
  static async open(page: Page) {
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    // The opening's own first page, not the loading page that shows it while the world is made (OR-23: the same words,
    // a prologue-page too, data-mode loading); Esc there is before there is an opening to leave.
    await page.waitForSelector('.prologue-page:not(.loading)', { timeout: 120000 });
    await page.keyboard.press('Escape');
    for (let i = 0; i < 40 && await page.locator('.prologue-page').count(); i++) {
      const meeting = page.locator('.page-meeting [data-act], .page-meeting button').first();
      if (await page.locator('.page-meeting').count() && await meeting.count()) { await meeting.click(); }
      else { await page.keyboard.press('Enter'); }
      await page.waitForTimeout(700);
    }
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('following an aim', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-follow-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('is an act among the four, and its next step stays gold once chosen', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, pointer: false,
      query: '?world=a1&origin=kin&opening' });
    await Journey.open(page);
    const follow = await Journey.offer(page);
    expect(await page.locator('.follow-aim').count()).toBe(0);
    expect([await follow.count(), await Journey.followed(page)]).toEqual([1, 0]);
    expect(await follow.innerText()).toMatch(/^(?:Set out|Resolve) to look for your father/);
    await follow.click();
    await page.waitForSelector('li[data-continues]', { timeout: 30000 });
    expect([await (await Journey.offer(page)).count(), await Journey.followed(page)]).toEqual([0, 1]);
    expect(await page.locator('.follow-aim').count()).toBe(0);
    // And the page tells what came of it (OR-41: the first act of play had told nothing, the rows only reshuffling).
    expect(await page.locator('.happened').first().innerText()).toMatch(/\w.+[.!?]/);
    // Gold is steady, never a flash: the same next step is gold at every sample, and a way on is always offered.
    for (let i = 0; i < 4; i++) {
      expect(await page.locator('li[data-continues]').count()).toBe(1);
      await page.waitForTimeout(400);
    }
    // Taken to the map (earned: hidden under compactification until a map is found, OR-1245), the aim's road is the
    // one the set-out is gold on (not cream beside a gold invitation).
    await Rail.earn(page);
    await page.keyboard.press('m');
    await page.waitForSelector('.route-card', { timeout: 30000 });
    expect(await page.locator('.rc-go.aimed').count()).toBe(1);
    // Set out on it: at the end, the scene is back with acts to take, and the aim's next step still gold or finished.
    await page.click('.rc-go.aimed');
    await page.waitForTimeout(8000);
    // Never inert: some control to go on with is on the page, whether the map or the scene. (Known gap, register PB-14:
    // stopped on the road by a meeting, the map offers Enter here but not the aim's own gold Set out to Fenkeep.)
    expect(await page.locator('button:visible').count()).toBeGreaterThan(0);
    // The map is a focus with its own menu (travel, the nearest roads, Put away the map): a road is taken from it
    // as an act,
    // and putting the map away brings the scene's four back, none of which is a road over into another hex.
    const roads = page.locator('.map-menu [data-action="map-road"]');
    if (await roads.count()) {
      await roads.first().click();
      await page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
        .kyrieMono.inspect().pending, null, { timeout: 120000 });
      await page.waitForTimeout(2500);
    }
    const away = page.locator('[data-action="put-away-map"], [data-action="back-to-place"]').first();
    await away.click(); await page.waitForTimeout(2500);
    await page.waitForSelector('ol.led li', { timeout: 60000 });
    // Its rows (the four and Something else…), not the line a look says under them (li.look-line, empty until said).
    const rows = page.locator('ol.led li:has([data-choice])');
    expect(await rows.count()).toBeGreaterThan(0);
    expect(await rows.count()).toBeLessThanOrEqual(5);
    expect(errors).toEqual([]);
  }, 300000);
  // A character who perceives no gold can still go: the map's set-out is there, not gold, and travelling by it comes
  // to a scene with acts to take (the owner, 15 November: gold is never required for ordinary travel).
  it('travels from the map with no aim followed, the set-out not gold', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, pointer: false,
      query: '?world=a1&origin=kin&opening' });
    await Journey.open(page);
    expect([await (await Journey.offer(page)).count(), await Journey.followed(page)]).toEqual([1, 0]);
    await Rail.earn(page);
    await page.keyboard.press('m');
    await page.waitForSelector('.board-you', { timeout: 30000 });
    const you = (await page.locator('.board-you').boundingBox())!;
    await page.mouse.click(you.x + you.width * 2.5, you.y + you.height - 4);
    await page.waitForSelector('.rc-go', { timeout: 30000 });
    expect(await page.locator('.rc-go.aimed').count()).toBe(0);
    await page.click('.rc-go');
    await page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
      .kyrieMono.inspect().pending, null, { timeout: 120000 });
    await page.waitForTimeout(3000);
    expect(await page.locator('button:visible').count()).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  }, 300000);
});
