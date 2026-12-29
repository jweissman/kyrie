/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { SetOut } from './support/set-out';

// The old woman's riddle on the page, at a desk and on a phone (OR-177's declared browser acceptance; the owner's
// playtest of 21 November: her answers had been mixed with unrelated world actions). Stopped for, the menu the page
// draws is her riddle: her three answers first, then only the ways off the green, and nothing of the drove's aim to
// take up ("Ask Owain how many head came down" had led it); answered, the green is the green again. Out of the adit
// first, as the page walk goes (test/page-walk-browser), by the rows a player sees: the badger in the old drift
// fought by the page's own fight, as it stands between the company and the fallen prop (under-the-fall.pin, since
// OR-461 to OR-464), and Ivor paid off the prop with the pinch-bar it turned up (the knot, OR-8801).
// The drove's life, asked for by name: another of the country's reasons comes out at Gatesend (OR-12270).
const outOfTheAdit = async (d: MonoDriver) => {
  for (const words of [/light a (torch|candle)/i, /^To the old gallery/, /^To the old drift$/, /^Attack$/,
    /^(?!Push).*old miner's pinch-bar/, /^Look at the fallen prop$/,
    /^Push the old pinch-bar out under the fallen prop/, /^Up to the old drift/,
    /^To the landing at Porthalen/]) {
    const offered = await d.offered(), row = offered.find(c => words.test(c.label));
    if (!row) { throw new Error(`${String(words)} is not offered: ${offered.map(c => c.label).join(' | ')}`); }
    const how = await d.act(row!.id);
    expect([String(words), row!.id, how, how === 'fallback' ? d.fellBack : '']).not
      .toEqual([String(words), row!.id, 'fallback', d.fellBack]);
    if (String(words) === String(/^Attack$/)) { await d.fight(); }
  }
  expect((await d.inspect()).place?.id).toBe('region__s1_green');
};
const answers = /^(Tell her it is|Say you do not know)/;
describe.skipIf(!process.env.KYRIE_BROWSER)('the old woman\'s riddle on the page', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-riddle-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`is the menu once stopped for, her answers first, at ${size.width}`, async () => {
      const { page, errors, driver: d } = await MonoBrowser.page(browser, size,
        { site, pointer: size.width < 600, query: '?world=iscoed&origin=drove' });
      page.setDefaultTimeout(8000);
      await page.waitForSelector('[data-mode="create"]', { timeout: 180000 });
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"], [data-mode="prologue"]', { timeout: 180000 });
      await outOfTheAdit(d);
      // Stopped for by her riddle's own act in what is at hand (the things lens, Look…), as a player finds it: with
      // every lens out (OR-8629) the place's rows have no page turned on from them, and a thing's look is no row of the
      // place the page draws (the look at her riddle had been pressed by its index, drawn nowhere: OR-8924).
      const stop = await d.inLens('look', /^Stop for the old woman/);
      expect(await stop.count()).toBe(1);
      await stop.click();
      await d.settle();
      // Stopped for, her riddle's page is open, her answers first (OR-1463: a thing's acts are its own page's, the
      // engaged frame open on it); put away, the place's menu as drawn leads with her answers, and has nothing
      // besides the ways off the green (the engine's rows, as the runner offers them: the-old-womans-riddle.pin). Read
      // as drawn: the inspection's choices are the scene's whole list, not the four (OR-7120: its first was a way).
      // The engine's question at the place (the inspection's asked, the rows the page draws, the four first), never the
      // menu's whole list, whose first are who is here (OR-8924's remainder: the choices led with the people's talk).
      const asked = async () => ((await d.inspect()).asked ?? []).map(c => c.label);
      const three = [expect.stringMatching(answers), expect.stringMatching(answers), expect.stringMatching(answers)];
      expect((await asked()).slice(0, 3)).toEqual(three);
      // Put away, her page and the lens she was stopped for by both, the place's own menu: under a lens, what the
      // scene leads with that the lens draws nowhere stands above its rows (LensKept, OR-10270: a way off the green,
      // "To the customs-house", over her answers under Look…), which is the lens's, not the place's menu.
      const lensed = async () => await page.locator('.glance .lens').count() > 0;
      for (let i = 0; i < 4 && ((await d.inspect()).mode !== 'explore' || await lensed()); i++) { await d.key('Escape'); }
      expect([(await d.inspect()).mode, await lensed()]).toEqual(['explore', false]);
      const drawn = () => page.locator('[data-menu] [data-action]').evaluateAll(es => es
        .map(e => (e as HTMLElement).innerText.split('\n')[0]!.trim()));
      const rows = await drawn();
      expect(rows.slice(0, 3)).toEqual(three);
      expect(rows.filter(r => /Owain|take it up/.test(r))).toEqual([]);
      expect(rows.filter(r => !answers.test(r) && !/^(To |Into |Out |Up |Down |Ways|More|Next page|Back)/.test(r)))
        .toEqual([]);
      await d.act((await d.offered()).find(c => /^Tell her it is a river/.test(c.label))!.id);
      const after = await drawn();
      expect(after.filter(r => answers.test(r))).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 600000);
  }
});
