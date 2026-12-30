/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { SheetUndercroft } from '../scripts/contact-sheet-undercroft';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { Rail } from './support/rail';

// Under the ground the map is the plan of the floor the company is on (OR-13725, OR-13871): opened by its mark on the
// rail, a room, a stair or a way on pressed on it does as its row does, gold is on the way the page leads and nowhere
// else, a room come to is drawn with those already there where they were, and the country is a touch away once its map
// is earned. Opt in with KYRIE_BROWSER=1.
class PlanPage {
  constructor(private readonly page: Page, private readonly driver: MonoDriver) {}
  // From the undercroft under the shrine, past its rat, into the barrow.
  async down(): Promise<void> {
    await this.page.waitForFunction(() => 'kyrieMono' in window);
    await this.page.evaluate(`window.kyrieMono.begin(${JSON.stringify(SheetUndercroft.begun)})`);
    await this.page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await this.driver.settle();
    await this.driver.pick(c => /^light:.*torch/.test(c.id), 'a torch');
    await this.driver.choose('Search');
    await this.driver.pick(c => /rat\/0:Attack/.test(c.id), 'the rat');
    await this.fought();
    await this.driver.pick(c => c.id === 'exit:region__s1_ud_barrow_passage', 'the old way');
    await this.driver.pick(c => /brood\/0:Attack/.test(c.id), 'the old rat');
    await this.fought();
  }
  private async fought(): Promise<void> {
    await this.driver.settle();
    if (await this.page.locator('.fight').count()) { await this.driver.fight(); await this.driver.settle(); }
  }
  async open(): Promise<{ rooms: Record<string, string>; go: string[]; led: string[] }> {
    await this.page.click('[data-control="map-mark"]');
    await this.page.waitForFunction(() => {
      const still = document.querySelector<HTMLImageElement>('.plan-still');
      return !!still?.complete && still.naturalWidth > 0;
    }, null, { timeout: 30000 });
    return this.page.evaluate(() => {
      const spots = [...document.querySelectorAll('.plan-over .spot')], id = (e: Element) => e.getAttribute('data-place')!;
      const rooms = spots.filter(e => e.querySelector('path')?.getAttribute('d')?.includes('Q')
        || (e.querySelector('path')?.getAttribute('d')?.split('L').length ?? 0) > 3);
      return { rooms: Object.fromEntries(rooms.map(e => [id(e), e.querySelector('path')!.getAttribute('d')!])),
        go: spots.filter(e => e.matches('.go')).map(e => e.getAttribute('data-act')!), led: spots.filter(e => e.matches('.led')).map(id) };
    });
  }
  async press(place: string): Promise<string | undefined> {
    await this.page.locator(`.plan-over .go[data-place="${place}"]`).click();
    await this.driver.settle();
    return (await this.driver.inspect()).place?.id;
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the plan of a floor', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-plan-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('opens by its mark under the ground at 390, its rooms pressed as rows, and nothing on it moves', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 390, height: 844 }, { site, query: '' });
    const plan = new PlanPage(page, driver);
    await plan.down();
    const [passage, mouth] = ['region__s1_ud_barrow_passage', 'region__s1_ud_barrow_mouth'];
    const led = (await driver.inspect()).glance?.acts.find(a => a.continues)?.choice, first = await plan.open();
    expect(Object.keys(first.rooms)).toEqual([passage]);
    // Every place pressed on it is a row of the page's, and the gold is on the one the page leads by.
    expect(first.go).toContain(`exit:${mouth}`);
    expect(first.led.map(id => `exit:${id}`)).toEqual(led ? [led] : []);
    expect(await plan.press(mouth)).toBe(mouth);
    const then = await plan.open();
    expect(Object.keys(then.rooms).sort()).toEqual([mouth, passage]);
    expect(then.rooms[passage]).toBe(first.rooms[passage]);
    // The country once its map is earned: the board, raised over the plan.
    expect(await page.locator('[data-action="country"]').count()).toBe(0);
    await Rail.earn(page);
    await page.locator('[data-action="country"]').click();
    await page.waitForSelector('.field-land.board', { timeout: 60000 });
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
