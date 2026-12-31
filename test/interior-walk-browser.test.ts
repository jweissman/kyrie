/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { LensPages } from './support/lens-pages';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// The interior walk in the browser (the owner, 14 November: CN-08, the half of the acceptance the page shows; the
// headless half is test/interior-walk). In a1's undertown at Fenkeep, under the corn-store: the salter talked to in
// the town first, then in, where the rail's map is the plan of the floor (OR-13725), beside the compass, and the column
// has the way on and the way out; a light; the lenses switched, each the scene's own and nothing done by it; the next
// place by the compass;
// a thing looked at; the rats fought with the target changed from one turn to the next; the place as it was after the
// fight; the way out by the compass, and the town again, where the map is back. At a laptop's 1280 by 800, and the
// rail and the column at each stop at an iPad upright too (the fight's hand at a tablet's size is
// test/fight-geometry-browser's); screenshots of each step to KYRIE_CONTINUITY_SHOTS where it is given
// (aesthetic/continuity/).
class Interior {
  constructor(readonly page: Page, readonly d: MonoDriver, readonly size: string) {}
  async shot(name: string) {
    const dir = process.env.KYRIE_CONTINUITY_SHOTS;
    if (!dir) { return; }
    await mkdir(dir, { recursive: true });
    await this.d.settle(); await this.page.waitForTimeout(500);
    await this.page.screenshot({ path: join(dir, `${this.size}-${name}.png`) });
  }
  count(selector: string) { return this.page.locator(selector).count(); }
  // Pressed where it is still drawn; whether it was.
  async pressed(selector: string): Promise<boolean> {
    try { await this.page.locator(selector).first().click({ timeout: 2000 }); } catch { return false; }
    await this.d.settle();
    return true;
  }
  // Gone to by the places lens: the way there or the walk there, among its four or the rest unfolded.
  async to(place: string) {
    await LensPages.way(this.page, s => this.d.click(s), place);
  }
  // Inside: the compass, and the plan of the floor where the country's map was; the way out a row of the engine's offer
  // like any other, its indicator at
  // its left (OR-188: it had been a row of the page's own, an arrow where the indicator stands); nothing across the
  // country offered.
  out() { return this.page.locator('.glance .choice-row', { hasText: /^\s*Out to / }); }
  // The compass and the map, rows of the menu (OR-13798).
  async had() {
    await Rail.aside(this.page, true);
    const had = { compass: await this.count('.scene-rail .opens-compass'), map: await this.count('.scene-rail [data-view="map"]') };
    await Rail.aside(this.page, false);
    return had;
  }
  // The compass walked by is on still (OR-8539): put away by its mark first, for the scene's own four.
  async inside() {
    await Rail.rest(this.page);
    const out = this.out(), had = await this.had();
    return { ...had, out: await out.count(), marked: await out.locator('> .row-mark').count() };
  }
  // What is asked at each size, the screen turned between them as a tablet is, and back to the first: one life walked
  // for both (a world begun and walked is most of a case's cost: each size had begun and walked its own).
  async sizes<T>(ask: () => Promise<T>): Promise<T[]> {
    const out: T[] = [];
    for (const [width, height] of Interior.sizes) {
      await this.page.setViewportSize({ width, height }); await this.d.settle();
      out.push(await ask());
    }
    const [width, height] = Interior.sizes[0];
    await this.page.setViewportSize({ width, height }); await this.d.settle();
    return out;
  }
  static readonly sizes = [[1280, 800], [820, 1180]] as const;
  static readonly within = { compass: 1, map: 1, out: 1, marked: 1 };
  async told() { return (await this.d.inspect()).log.length; }
  async place() { return (await this.d.inspect()).place?.id; }
  // A fight fought to its end by the company's own tactics (T), and gone on from; none where it was foregone.
  async fought() {
    for (let guard = 0; guard < 80; guard++) {
      const state = await this.d.inspect();
      if (state.mode !== 'combat') { return; }
      if (state.combat?.outcome || state.choices.some(c => c.id === 'onward')) {
        await this.d.pick(c => c.id === 'onward', 'go on'); return;
      }
      if (state.combat?.ours) { await this.d.key('t'); } else { await this.page.waitForTimeout(40); }
    }
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the interior walk, in the browser', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-interior-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('at 1280x800, its rail and column at 820x1180 too', async () => {
    const [width, height] = Interior.sizes[0];
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=kin&earned' });
    const w = new Interior(page, d, `${width}x${height}`), steps: string[] = [];
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page); await d.settle();
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    // Someone talked to: the salter on the green, of the rats in the corn-store.
    await w.to('region__s2_green');
    await d.talk();
    await d.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait');
    // The job is asked after once told what the matter is (OR-423, OR-370).
    await d.pick(c => /how things are/.test(c.label), 'how things are');
    await d.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
    await w.shot('01-talked'); steps.push('talked');
    await d.away();
    // In, under the corn-store, a light made (in the dark the company has no tools: Surfaces, the compass shut with
    // no way on, OR-211): the compass, and the plan of the floor for a map, two of its rooms known.
    await w.to('region__s2_u_store'); await w.to('region__s2_u_cellar');
    await d.pick(c => /light|Light/.test(c.label), 'a light');
    expect(await w.sizes(() => w.inside())).toEqual(Interior.sizes.map(() => Interior.within));
    await w.shot('02-in-the-cellar'); steps.push('in');
    // The lenses switched: each drawn in the column, and nothing done by turning one on (nothing told, still here).
    const at = await w.place(), told = await w.told();
    const turned = await w.sizes(async () => {
      const parts: string[] = [];
      for (const part of ['look', 'wait', 'go'] as const) {
        if (!await Rail.has(page, `.rail-mark.opens-${part}:not([disabled])`)) { continue; }
        parts.push(part);
        await d.click(`.rail-mark.opens-${part}`);
        expect([part, await w.count('.glance .lens')]).toEqual([part, 1]);
        await w.shot(`03-lens-${part}`);
        await d.click(`.rail-mark.opens-${part}`);
      }
      return parts;
    }).then(each => each.flat());
    expect([await w.place(), await w.told()]).toEqual([at, told]);
    expect(turned.length).toBeGreaterThan(2);
    steps.push(`lenses ${turned.join(', ')}`);
    // The warren by its way.
    if (await w.place() !== 'region__s2_u_warren') { await w.to('region__s2_u_warren'); }
    await w.shot('04-the-way-on');
    // A thing looked at, by the things lens: something told of it.
    if (await Rail.has(page, '.rail-mark.opens-look:not([disabled])')) { await d.click('.rail-mark.opens-look'); }
    // A row that looks (the lens's first had become an act at a risk, MT-15's culvert, or the way down looked into,
    // SI-09, which a spec of a look should not lean on).
    const looks = '.glance .lens [data-act]:has-text("Look") >> nth=0';
    const thing = page.locator(looks);
    if (await thing.count()) {
      const before = await w.told();
      await d.click(looks);
      // One that asks again before it is done (a change at a risk: the culvert's foul air propped clear, needing brawn,
      // which MT-15 put back by the warren's way down) is chosen again, as a player who has read what it risks, as
      // MonoDriver.pick does.
      if ((await d.inspect()).armed) { await d.click(looks); }
      expect(await w.told()).toBeGreaterThan(before);
      steps.push('a thing looked at');
    }
    await w.shot('05-a-thing-looked-at');
    await Rail.rest(page); await d.settle();
    // The rats fought on the fight's page by the company's own tactics: on the SRD's bodies (DR-367) a first-level
    // warrior beats two of one hit point, but may take five of his twelve for it, so it is no fight foregone. Then
    // the nest's buck, struck by the hand's own Attack: a target chosen for the blow, and another from one turn to the
    // next, where more than one stands (test/interior-walk changes it headlessly).
    await d.pick(c => c.id === 'region__s2_u_rats/0:Attack', 'the rats');
    await w.fought();
    expect((await d.inspect()).mode).not.toBe('combat');
    await w.to('region__s2_u_nest');
    await d.pick(c => c.id === 'region__s2_u_buck/0:Attack', 'the buck');
    await d.engage();
    const picked: string[] = []; let foes = 0, struck = 0;
    for (let guard = 0; guard < 80 && (await d.inspect()).mode === 'combat'; guard++) {
      const state = await d.inspect();
      if (state.combat?.outcome || state.choices.some(c => c.id === 'onward')) { await d.pick(c => c.id === 'onward', 'go on'); break; }
      if (!state.combat?.ours) { await page.waitForTimeout(40); continue; }
      if (picked.length + struck < 2 && await w.count('.fight .hand-menu [data-action="attack"]')) {
        // The fight may end between the hand's being counted and its press: what stands is then read again.
        if (!await w.pressed('.fight .hand-menu [data-action="attack"]')) { continue; }
        const targets = page.locator('.fight .foes .fighter.target');
        const n = await targets.count(); foes = Math.max(foes, n);
        if (n) {
          const at = picked.length % n, id = await targets.nth(at).getAttribute('data-fighter');
          if (picked.length === 1) { await w.shot('06-the-target-changed'); }
          await targets.nth(at).locator('.pick').first().click(); await d.settle();
          // The blow told, and with it, it may be, the fight's end, before the next is asked for.
          await page.waitForTimeout(500);
          picked.push(id ?? '');
          continue;
        }
        // The one foe left is struck at once, and whom is not asked (the buck, alone in its nest).
        if (state.combat.foes.filter(f => f.hp > 0).length === 1) {
          struck++; await page.waitForTimeout(500); continue;
        }
        // No foe to aim at: the hand closed by its own Attack again, not by Escape, which is the way out of play now
        // (the game's own page, e45d964d0) and had left the fight for it.
        if (!await w.pressed('.fight .hand-menu [data-action="attack"]')) { continue; }
      }
      await d.key('t');
    }
    expect((await d.inspect()).mode).not.toBe('combat');
    expect(picked.length + struck).toBeGreaterThan(0);
    if (picked.length > 1 && foes > 1) { expect(new Set(picked).size).toBeGreaterThan(1); steps.push('target changed'); }
    // The place as it was after the fight: still inside, its compass and its lenses.
    await w.to('region__s2_u_warren');
    expect(await w.place()).toBe('region__s2_u_warren');
    expect(await w.sizes(() => w.inside())).toEqual(Interior.sizes.map(() => Interior.within));
    await w.shot('07-after-the-fight'); steps.push('after the fight');
    // Out by the way out: walked, and the town again, where the map is back (folded with the lenses, once earned: the
    // walk is begun on the earned stage, ?earned, as a map found earns it; the lenses' marks stand from the start, so
    // pressing one no longer earned it on the way) and the compass still, the character's own from the start (OR-1880).
    await d.click('.glance .choice-row:has-text("Out to") >> nth=0');
    expect(await w.sizes(async () => Object.values(await w.had())))
      .toEqual(Interior.sizes.map(() => [1, 1]));
    await w.shot('08-out-in-the-town'); steps.push('out');
    console.log(`INTERIOR ${width}x${height}: ${steps.join(' | ')} (targets ${picked.join(', ')})`);
    expect(errors).toEqual([]);
    await page.close();
  }, 400000);
});
