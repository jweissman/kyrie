/// <reference lib="dom" />
// Enter takes the lit row, so the light is the page's own offer. On a page that stands while an act is done, the light
// had stayed at the height it was, on whatever row had moved up there: a way back past the gold, a shop an hour and
// more away (impatient-presser-v3-9; OR-12675). After every press it is on the row the engine lights. Opt in with
// KYRIE_BROWSER=1.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { HowStands } from './support/how-stands';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';

interface Row { id: string; n: string; lit: boolean }
interface Now { mode: string; pending: boolean; lit?: string; armed?: string }
class Light {
  static idle(page: Page) {
    return page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): Now } })
      .kyrieMono.inspect().pending, null, { timeout: 60000 });
  }
  // The first way out of the place gone by.
  static async gone(page: Page) {
    await page.evaluate(() => {
      interface Row { command?: string; children?: Row[] }
      const game = (window as unknown as { kyrieMono: { inspect(): { choices: Row[] };
        act(command: string, said: string): unknown } }).kyrieMono;
      const all = (rows: Row[]): string[] => rows.flatMap(r => [r.command ?? '', ...all(r.children ?? [])]);
      const way = all(game.inspect().choices).find(c => c.startsWith('go('))!;
      return game.act(way, 'Go');
    });
    await Light.idle(page);
  }
  // What the engine lights, and the rows drawn with the one the light is on: read together, two frames on. Read one
  // after the other, the page had been a drawing behind, and was red once on a slow runner (31 December).
  static read(page: Page): Promise<{ now: Now; rows: Row[] }> {
    return page.evaluate(async () => {
      for (let n = 0; n < 2; n++) { await new Promise(drawn => { requestAnimationFrame(drawn); }); }
      return { now: (window as unknown as { kyrieMono: { inspect(): Now } }).kyrieMono.inspect(),
        rows: [...document.querySelectorAll<HTMLElement>('.zx-row')].map(r => ({ id: r.dataset.row!,
          n: r.dataset.n!, lit: r.classList.contains('lit') })) };
    });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the light on a page that stands while acts are done', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-lit-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  it('is on the row the engine lights, after every press', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=pufopude&render=spectrum' });
    await MonoBrowser.scripted(page, 'pufopude', 'map');
    const seen: string[] = [], done = new Set<string>();
    for (let n = 0; n < 24; n++) {
      await Light.idle(page);
      const { now, rows } = await Light.read(page);
      // A grave row chosen once asks again, and has the light until it is answered.
      if (now.mode === 'explore' && now.lit && !now.armed) {
        const on = rows.find(r => r.lit)?.id;
        expect([n, on]).toEqual([n, now.lit]);
        seen.push(now.lit);
      }
      // A talk is left at its first page: a keeper's has twenty things to ask, and it is the place's page that is read.
      if (now.mode === 'talk') { await page.keyboard.press('Escape'); await page.waitForTimeout(80); continue; }
      // An act done where the company stands, where one is offered that has not been; else what is lit, or, that done
      // before, whatever has not been.
      const ways = /^(?:go|exit|travel|focus|place|lens|attack|ascend|descend)|#talk$/;
      const act = rows.find(r => !r.lit && !done.has(r.id) && !ways.test(r.id))
        ?? (now.lit && done.has(now.lit) ? rows.find(r => !r.lit && !done.has(r.id)) : undefined);
      done.add(act?.id ?? now.lit ?? '');
      await page.keyboard.press(act?.n ?? 'Enter');
      await page.waitForTimeout(80);
    }
    expect(seen.length).toBeGreaterThan(8);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
  // A page opened from the party's aside by the hand: the aside's row had kept the focus, and Enter pressed it again,
  // so that nothing came of it (impatient-presser-v3-9, P71, P73; OR-12676).
  it('is what Enter takes on a page the aside opened', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=pufopude&render=painted' });
    await MonoBrowser.scripted(page, 'pufopude', 'map');
    await Rail.aside(page, true);
    await page.click('.aside >> text=See your aims'); await Light.idle(page);
    expect((await Light.read(page)).now.mode).not.toBe('explore');
    // Its last row is the way back.
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): Now } }).kyrieMono.inspect()
      .mode === 'explore', null, { timeout: 2000 });
    // Left scrolled, the aside is read from its head at the next place, whoever leads the company first (OR-12268).
    const down = () => page.evaluate(() => document.querySelector('.aside-in')!.scrollTop);
    await page.evaluate(() => { document.querySelector('.aside-in')!.scrollTop = 90; });
    const was = await down();
    await Light.gone(page); await page.waitForTimeout(400);
    expect([was > 40, await down()]).toEqual([true, 0]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
  // The Spectrum has no aside (DR-630): the same page opened by the hand from how the company stands.
  it('is what Enter takes on a page opened from how the company stands, in the Spectrum', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=pufopude&render=spectrum' });
    await MonoBrowser.scripted(page, 'pufopude', 'map');
    await HowStands.open(page);
    await page.click(HowStands.row('aims')); await HowStands.up(page, false); await Light.idle(page);
    expect((await Light.read(page)).now.mode).not.toBe('explore');
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): Now } }).kyrieMono.inspect()
      .mode === 'explore', null, { timeout: 2000 });
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
