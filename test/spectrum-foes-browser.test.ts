/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { FightSave } from './support/fight-save';
import { FightFit } from './support/fight-fit';

// The Spectrum's foes are the picture of its fight too (DR-482, OR-12541): each drawn, lit out of the dark, as large
// as its region allows and none of its words cut or over another's; and drawn on a page opened from its file, as the
// contact sheets open them, whose every fight in this dress had shown no foes (OR-12570).
const asked = !!process.env.KYRIE_BROWSER;
// The least part of the screen's height a figure stands, by how many there are, at a desk and on a phone.
const least: Record<number, readonly [number, number]> = { 1: [0.3, 0.2], 3: [0.13, 0.1], 6: [0.08, 0.08] };
describe('the Spectrum\'s foes in a browser', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-zx-foes-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(MonoBrowser.pictures);
  }, 300000);
  afterAll(async () => { await browser?.close(); if (site) { await rm(site, { recursive: true, force: true }); } });
  it.each([[1, 1], [2, 3], [4, 6]] as const)('stand in the light, %i against %i', async (company, foes) => {
    if (!asked) { return; }
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site,
      query: '?render=spectrum' });
    const press = (words: RegExp) => page.locator('.zx [data-row]', { hasText: words }).first().click();
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(await FightSave.text(company, foes))})`);
    await page.waitForSelector('.zx [data-row]', { timeout: 120000 });
    await d.settle();
    await press(/light a candle/i);
    const came = await page.waitForSelector('.zx-fight', { timeout: 4000 }).then(() => true, () => false);
    if (!came) { await press(/^\s*Attack/); }
    await page.waitForSelector('.zx-fight .zx-rows li');
    await press(/Engage/);
    const faults: string[] = [];
    for (const [width, height] of [[1280, 800], [1366, 650], [1920, 960], [390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await d.settle(); await page.waitForTimeout(600);
      const tall = await FightFit.figures(page), floor = least[foes]![width < 900 ? 1 : 0];
      if (tall.length !== foes || Math.min(...tall) < floor) {
        faults.push(`${width}x${height}: figures of ${tall.map(t => t.toFixed(2)).join(' ')} of the screen's height`);
      }
      faults.push(...(await FightFit.faults(page, false, '.zx-fight')).map(f => `${width}x${height}: ${f}`));
    }
    expect([faults, errors]).toEqual([[], []]);
    await page.close();
  }, 240000);
});
