/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// Spells are prepared on the caster's page, each prepared spell with what could be prepared in its place, a touch
// each; the place says nothing of it (OR-12934: its row had opened that page, and no more). Play 9 found a fold three
// deep on the place, "Prepare spells › In place of Bless (first-level slot) › Dark Bolt" (M17-25). On the character
// page's section B (OR-8189's slice 2), each level's slots with the spell prepared in each; what could be prepared
// instead, a page of the frame's menu beside it (SheetMenu, OR-8545). Opt in with KYRIE_BROWSER=1.
describe.skipIf(!process.env.KYRIE_BROWSER)('preparing spells', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-prepare-'));
    await SiteBuild.site(site, { fixtures: true });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('is done on the caster\'s page, first of what waits there, a spell in place of another', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 820, height: 1180 },
      { site, pointer: true, query: '?campaign=test/fixtures/march/serewater-march.campaign.json' });
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await driver.enter();
    await driver.key('c');
    await page.locator('.members.roster').getByRole('button', { name: /^Dori/ }).click();
    await driver.settle();
    await driver.click('.sheet-menu [data-choice="prepare"]');
    await driver.settle();
    const prepared = page.locator('.character .spells .spell-level').first();
    expect(await prepared.locator('h4').innerText()).toMatch(/level\s*\d+ of \d+ ready/i);
    // The first spell prepared, then the first of what could be in its place.
    expect(await page.locator('[data-sheet="abilities"] .sheet-asked .asked').innerText()).toBe('Prepare another spell');
    await driver.click('.sheet-menu .sheet-list .choice-row, .sheet-menu .choice-row');
    const name = (await page.locator('.sheet-menu .choice-row .row-label').first().innerText()).trim();
    await driver.click('.sheet-menu .choice-row');
    expect(await page.evaluate(() => document.body.innerText)).toContain(`Dori spends an hour over ${name}`);
    expect(errors).toEqual([]);
  }, 120000);
});
