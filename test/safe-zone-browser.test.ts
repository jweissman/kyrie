/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { SafeZone } from './support/safe-zone';
import { LensPages } from './support/lens-pages';
import { Rail } from './support/rail';
import { Turned } from './support/turned';
import { SetOut } from './support/set-out';

// Everything that can be touched stays inside the safe zone the page itself draws (?safe), through the first hour's
// pages, as a player goes through them: the life chosen, the road in, the town, Go… opened, a talk, the corn-store and
// its cellar, the rats fought and after, the map, and a town's own country, where the way into the town is offered on
// the map's card (the owner, 11 November late: safe zones not reliably respected; and in a town's hex the town had
// been only under Go…). At an iPad held either way, a desktop and a phone (SAFE_SIZES), by one life walked at the
// first and turned to each at every page (it had begun a life for each size); SAFE_SHOTS keeps a picture of each page
// with the zone drawn. Opt in with KYRIE_BROWSER=1.
const sizes = (process.env.SAFE_SIZES ?? '1180x820,390x844').split(',').map(s => s.split('x').map(Number) as [number, number]);
// One life walked for every size, each page checked at each (Turned), and the walk itself done at the first size.
class Pages {
  readonly found: string[] = [];
  constructor(readonly page: Page, readonly d: MonoDriver) {}
  async check(name: string) {
    await this.d.settle();
    await Turned.each(this.page, sizes, async size => {
      for (const b of await SafeZone.breaches(this.page)) { this.found.push(`${size} ${name}: ${b}`); }
      if (process.env.SAFE_SHOTS) {
        await mkdir(process.env.SAFE_SHOTS, { recursive: true });
        await this.page.screenshot({ path: join(process.env.SAFE_SHOTS, `${size}-${name}.png`) });
      }
    });
    await this.d.settle();
  }
  async here(): Promise<string | undefined> { return (await this.d.inspect()).place?.id; }
  // Gone to by the places lens (CN-01): the way there or the walk there, among its four or the rest unfolded.
  async to(place: string) {
    const { page } = this;
    if (await page.locator('.act.opens-go').count()) { await page.click('.act.opens-go'); await this.d.settle(); return; }
    // A journey is held to set out on (OR-111); the driver holds what is held.
    await LensPages.way(page, s => this.d.click(s), place);
  }

}

describe.skipIf(!process.env.KYRIE_BROWSER)('the safe zone', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-safe-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  {
    const [width, height] = sizes[0]!;
    it(`holds everything that can be touched at ${sizes.map(s => s.join('×')).join(' and ')}`, async () => {
      const { page, driver } = await MonoBrowser.page(browser, { width, height },
        { site, pointer: false, query: '?world=a1&origin=kin&safe' });
      const p = new Pages(page, driver);
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await p.check('creation');
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      await p.check('opening');
      await p.to('region__s2_green');
      await p.check('town');
      await Rail.open(page, 'go'); await p.check('go-open'); await driver.key('Escape');
      // The book, which the zone had never been checked on: its Back stood 14px from the top (the contact sheet).
      await driver.mode('c'); await p.check('character'); await driver.mode('i'); await p.check('pack');
      await driver.shut();
      await driver.talk(); await p.check('talk-lens');
      await page.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait');
      await p.check('talk');
      // The job is asked after once told what the matter is (OR-423, OR-370).
      await driver.pick(c => /how things are/.test(c.label), 'how things are');
      await driver.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
      await driver.away();
      // The job taken up, followed from the notes (a list of what is held); the place's own offer is the scene's.
      await driver.mode('j');
      await page.locator('.notes-group[data-kind="matter"] .note-card').last().click();
      await page.locator('.sheet-menu [data-choice^="notes:follow:"]').click(); await driver.settle();
      // Followed, as any act is done, the page is back at the scene.
      await p.to('region__s2_u_store');
      await p.to('region__s2_u_cellar');
      await driver.pick(c => /light|Light/.test(c.label), 'a light');
      await p.check('cellar');
      // The nest's buck: by a light the warren's two rats are a warrior's in one act (Foregone).
      await p.to('region__s2_u_warren'); await p.to('region__s2_u_nest');
      await driver.pick(c => c.id === 'region__s2_u_buck/0:Attack', 'the buck');
      let fought = false;
      for (let guard = 0; guard < 200; guard++) {
        const state = await driver.inspect();
        if (state.mode !== 'combat') { break; }
        if (state.combat?.ours && !state.combat.outcome) {
          if (!fought) { await p.check('fight'); fought = true; }
          await driver.key('t');
        }
        else if (state.combat?.outcome) { await p.check('fight-end'); await driver.pick(c => c.id === 'onward', 'go on'); }
        else { await page.waitForTimeout(20); }
      }
      expect(fought).toBe(true);
      await p.check('after-fight');
      await p.to('region__s2_u_warren'); await p.to('region__s2_u_cellar'); await p.to('region__s2_u_store'); await p.to('region__s2_green');
      // Out by the map to the next hex, and back into Fenkeep's own country (a1: hex 89) by its step.
      await driver.mode('m');
      await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 180000 });
      await p.check('map');
      const you = (await page.locator('.board-you').boundingBox())!;
      // The hex below your mark, clear of the card, whose height follows its rows (the click had gone through the card
      // at 1180 wide once the map's menu had a row more).
      await page.mouse.click(you.x - 20, you.y + you.height + 72);
      await page.waitForSelector('.plan [data-action="set-out"]', { timeout: 30000 });
      await p.check('map-chosen');
      await MonoDriver.press(page, '.plan [data-action="set-out"]');
      await driver.settle();
      await p.check('hex');
      // Into Fenkeep's own country (a1: hex 89), as a journey across country comes to it or is stopped in it: the
      // board's tap on the hex takes the town, so the journey is made as automation makes one (kyrieMono.act).
      await page.evaluate(() => (window as unknown as { kyrieMono: { act(c: string, s: string): void } }).kyrieMono
        .act('travel:region__t89', 'Go to the country about Fenkeep'));
      // A journey made from the scene comes to the country's scene, its way into the town among the acts (no map card).
      await page.waitForSelector('ol.led li', { timeout: 60000 });
      await p.check('town-hex');
      // The compass walked by is on still (OR-8539): the scene's own four are under it.
      await Rail.rest(page);
      const into = page.locator('ol.led li', { hasText: 'Fenkeep' }).locator('button').first();
      expect(await into.textContent()).toContain('Fenkeep');
      await into.click();
      await driver.settle();
      expect(await p.here()).toMatch(/^region__s2_/);
      await p.check('entered');
      expect(p.found).toEqual([]);
      await page.close();
    }, 900000);
  }
});
