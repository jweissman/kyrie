/// <reference lib="dom" />
// With a phone held sideways the rows of a step of creation had lain over the words at the page's foot, and a press on
// Set out now took a row instead (OR-12926): at every step, whatever stands at the foot takes its own press. Opt in
// with KYRIE_BROWSER=1. The first step's foot is under its one small arrow, which stands clear of it (OR-13304).
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// Each of the foot's words, and whatever takes a press in the middle of it where that is not itself.
const under = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.composed :is(.edge-mark, .fold-mark)')]
  .filter(e => e.offsetParent && getComputedStyle(e).visibility === 'visible').map(e => {
    const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return [e.textContent!.trim(), hit && (e.contains(hit) || hit.contains(e)) ? 'itself' : `under ${hit?.className ?? 'nothing'}`];
  }));
describe.skipIf(!process.env.KYRIE_BROWSER)('creation on a phone held sideways', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-sideways-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); }, 60000);
  it('has every word at its foot take its own press, at every step, to the life begun', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 844, height: 390 }, { site, query: '?world=kite' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    const step = () => page.getAttribute('.creation', 'data-page'), feet = new Set<string>(), steps: string[] = [];
    for (let n = 0; n < 14 && await step() !== 'go'; n++) {
      await page.waitForSelector('[data-option]');
      const where = await step(), folded = page.locator('[data-action="step-fold"][aria-expanded="false"]');
      if (await folded.count()) { await folded.click(); }
      const foot = await under(page);
      expect([where, ...foot.filter(([, hit]) => hit !== 'itself')]).toEqual([where]);
      steps.push(where!);
      foot.forEach(([words]) => feet.add(words!));
      if (process.env.KYRIE_SHOTS) { await page.screenshot({ path: `${process.env.KYRIE_SHOTS}/sideways-${n}-${where}.png` }); }
      await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not([data-option="commoner"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
        { timeout: 60000 });
    }
    expect([...feet]).toContain('Set out now');
    expect(steps.length).toBeGreaterThan(4);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
