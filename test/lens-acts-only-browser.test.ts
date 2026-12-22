/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { LensPages } from './support/lens-pages';
import { Rail } from './support/rail';

// A lens's list is its acts and nothing else (the owner, 15 November: "some text interspersed in the action list; it
// should basically never be the case; I think it's trying to be a category marker"): unfolded whole, the talk lens had
// headed each one's acts with their name (WELLBY over "Talk to Wellby"), and the look lens put the corn-store padlock's
// name over its words, then the same words again under the act. Each act's own words say what it is done to.
describe.skipIf(!process.env.KYRIE_BROWSER)('a lens', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-lens-acts-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('lists only acts, each lens at a town\'s camp unfolded whole', async () => {
    const { page, driver } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, pointer: false,
      query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.click('[data-action="start"]'); await driver.settle();
    await Rail.click(page, '.rail-mark.opens-go'); await driver.settle();
    await page.locator('.glance .lens [data-act]').first().click(); await driver.settle();
    const stray: string[] = [];
    for (const part of ['go', 'look', 'wait', 'talk']) {
      await Rail.click(page, `.rail-mark.opens-${part} >> nth=0`); await driver.settle();
      await LensPages.every(page, async () => {
        stray.push(...(await page.evaluate(() => [...document.querySelectorAll('.glance .do-col *')].filter(e =>
          // What is seen of a thing is said once above the acts, never among them (Glance's lens-seen), not stray; nor
          // the second look's reserved line (SecondLook.Line, OR-2557: the considered row's words), which stands at
          // the foot of the lens's rows.
          !e.children.length && e.textContent?.trim() && !e.closest('[data-act], button, .lens-seen, .look-line'))
          .map(e => `${e.className}: ${e.textContent!.trim().slice(0, 60)}`)
          // The look line under the rows, never between them (OR-8485: between the rows kept above a lens and its own).
          .concat([...document.querySelectorAll('.glance .do-col .lens .look-line')].filter(l =>
            [...document.querySelectorAll('.glance .do-col .lens [data-act]')].some(a =>
              l.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)).map(() => 'a look line above a row'))))
          .map(t => `${part}: ${t}`));
      });
    }
    expect(stray).toEqual([]);
  }, 300000);
});
