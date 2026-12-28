/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// The map is a thing to plan with (the play-structure investigation's PT-27: it could not be clicked), and the one
// map (the owner, 4 November, late): play begins on it, and a place on it is chosen by pointing or by the keys, says
// whether the company has been there and the way there, and is entered (a town) or set out for (anywhere else); the
// journey is told where it comes to. From the notes, too, each place known is somewhere to set out for
// (PT-25: the notes were a ledger, not a plan). Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('the map and the notes, to plan with', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-map-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  // One life for both (a world begun is most of a case's cost): on a phone the map is the whole stage (Mission 18, the
  // owner's correction): where you are is on it, nothing runs past the screen's edge, and where you are is said in a
  // card at its foot, whole (the register's NAV-05 and PRE-04: names cut on a phone; the map untested at 390 px). The
  // rest of the country is a drag away. Then at a desk, pointed at, a hex of country known is a waypoint set out for,
  // your mark walking the way there on the map before the journey is told where it comes to (the owner, OWN-48): a
  // touch chooses, and shows the way; a second touch on it sets out (the owner, 4 November: one touch had set out at
  // once, and taken him where he had not meant to go). A town chosen by the keys and set out for is
  // test/board-browser's; a march-stone's road and the country drawn beyond it, test/map-set-out's, headless.
  it('at 390 by 844 fills the stage with the map, you on it, its card at its foot; at a desk sets out for a hex on a second touch', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, pointer: true, query: '?world=kite&origin=kin' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    // Play begins in the town (Mission 20's amendment 1): M raises the map, earned (OR-1245).
    await Rail.earn(page);
    await page.keyboard.press('m');
    await page.waitForSelector('.field-land.board[data-board="ready"] .board-you', { timeout: 120000 });
    await page.waitForTimeout(2000);
    const fit = await page.evaluate(() => {
      const map = document.querySelector('.field-land canvas')!.getBoundingClientRect();
      const stage = document.querySelector('.world-page .surface')!.getBoundingClientRect();
      const you = document.querySelector('.board-you')!.getBoundingClientRect();
      // Raised by M the map opens on the aim followed (its plan), or else where the company is: whichever card it is.
      const plan = document.querySelector('.world-page .focus > *')!.getBoundingClientRect();
      return { names: document.querySelectorAll('.board-labels [data-action="map-place"]').length,
        whole: map.width >= stage.width - 1 && map.height >= stage.height - 1,
        you: you.left >= 0 && you.right <= innerWidth && you.top >= 0 && you.bottom <= innerHeight,
        wide: document.documentElement.scrollWidth > innerWidth,
        plan: plan.left >= 0 && plan.right <= innerWidth && plan.bottom <= innerHeight };
    });
    expect(fit.names).toBeGreaterThan(4);
    expect(fit).toEqual({ names: fit.names, whole: true, you: true, wide: false, plan: true });
    // At a desk's size, by the mouse.
    await page.setViewportSize({ width: 1440, height: 900 });
    const from = (await driver.inspect()).place?.id;
    await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 180000 });
    await page.waitForTimeout(6000);
    const you = (await page.locator('.board-you').boundingBox())!;
    // West of the company, clear of the card that comes up at the right: a hex the card would cover is brought out
    // from under it, and a second touch at the same point is then on another hex.
    const at = { x: you.x - you.width * 1.5, y: you.y + you.height - 4 };
    await page.mouse.click(at.x, at.y);
    await page.waitForSelector('.plan [data-action="set-out"]', { timeout: 30000 });
    await page.mouse.click(at.x, at.y);
    await page.waitForFunction(was => (window as unknown as { kyrieMono: { inspect(): { place?: { id: string } } } })
      .kyrieMono.inspect().place?.id !== was, from, { timeout: 60000 });
    await driver.settle();
    const after = await driver.inspect();
    expect([after.mode, after.place?.id !== from]).toEqual(['explore', true]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
