import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { ArenaRules } from '../scripts/arenas/arena-rules';
import { SiteBuild } from '../src/cli/site-build';
import type { Arena } from '../web/arenas/arena-types';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { MonoBrowser } from './support/mono-browser';

// The hall and the run under it are one place on one page (DR-730, OR-14349): two bare floors of the same walls, a
// crystal and a stair in the one, and the stair's foot in the other.
class Joined {
  private static floor(kind: string, more: Partial<Arena>): Arena {
    return { ...HallRoom.arena(), kind, name: kind, ...more };
  }
  static arenas(): Arena[] {
    const { pointed = [] } = HallRoom.arena();
    const gem = { name: 'gem', what: 'thing', kind: 'gem', at: [31, 19.5, 1, 1],
      outline: [[31, 19], [32, 19], [32, 20.5], [31, 20.5]] } as const;
    return [Joined.floor('hall-of-the-tree', { pointed: [...pointed, gem],
      crystals: [{ name: 'gem', of: 'mage', cut: 'spire', at: [31.5, 20], reach: 0.4 }],
      spawns: [{ id: 'stair', at: [26, 20], facing: 0, through: [20, 19, 5, 2], to: { arena: 'the-undercroft', way: 'up' } }] }),
    Joined.floor('the-undercroft', { start: { at: [10, 16] },
      spawns: [{ id: 'up', at: [10, 16], facing: 0, through: [4, 15, 5, 2], to: { arena: 'hall-of-the-tree', way: 'stair' } }] })];
  }
  static async held(page: Page, key: string, ms: number): Promise<void> {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the hall and the run under it', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  const server = Bun.serve({ port: 0, fetch: async r => SiteBuild.serve(site, r) });
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-joined-'));
    await Promise.all([SiteBuild.arenas(site), SiteBuild.hall(site), mkdir(join(site, 'arenas/made'), { recursive: true })]);
    await Bun.write(join(site, 'arenas/made/arenas.js'), `self.kyrieArenas=${JSON.stringify(Joined.arenas())};
      self.kyrieRules=${JSON.stringify(await ArenaRules.all())};`);
    browser = await MonoBrowser.launch();
  }, 120000);
  afterAll(async () => { await browser.close(); await server.stop(true);
    await rm(site, { recursive: true, force: true }); });
  test('a calling is tried, asked for and taken; the stair begins the run on the same page; and up again one is the same',
    async () => {
    const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    const card = page.locator('.arena-card'), run = page.locator('.hall-words:not([hidden])');
    await page.goto(`http://localhost:${server.port}/arenas/index.html`);
    await card.getByText('hall-of-the-tree').waitFor();
    await Joined.held(page, 'd', 60);
    await card.getByText('Try its light').waitFor();
    await page.keyboard.press('e');
    await card.getByText('Be a mage?').waitFor();
    await page.keyboard.press('2');
    await card.getByText('Try its light').waitFor();
    await page.keyboard.press('e');
    await page.keyboard.press('1');
    await card.getByText('Its light has gone into you.').waitFor();
    await Joined.held(page, 'a', 1900);
    await run.waitFor({ state: 'attached', timeout: 20000 });
    // Nobody walks there until the dark of the stair has gone.
    await page.locator('.arena-frame:not([data-away])').waitFor();
    // And nothing has gone on in that dark.
    await page.locator('.hall-line').filter({ hasText: /^5 of 5 hit points.*Level 1.*0:0[01]/ }).waitFor({ timeout: 2000 });
    // One page and one canvas, and none of the hall's own words over the run.
    expect([await page.locator('.arena-frame > canvas').count(), await card.isVisible()]).toEqual([1, false]);
    await Joined.held(page, 'd', 300);
    await Joined.held(page, 'a', 1500);
    await card.getByText('You came up at level 1').waitFor();
    expect(await page.locator('.hall-words, .hall-things, .hall-lights').count()).toBe(0);
    await page.keyboard.press('d');
    await card.getByText('A mage').waitFor({ timeout: 12000 });
    await page.close();
  }, 60000);
  // OR-14369.
  test('whoever takes the warrior\'s crystal goes down with a sword, and strikes', async () => {
    const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
    await page.addInitScript(() => { Object.defineProperty(window, 'kyrieArenas', { configurable: true,
      set: (all: Arena[]) => {
        const own = all.map(a => ({ ...a, ...a.crystals && { crystals: a.crystals.map(c => ({ ...c, of: 'warrior' })) } }));
        Object.defineProperty(window, 'kyrieArenas', { value: own });
      } }); });
    const card = page.locator('.arena-card'), run = page.locator('.hall-words:not([hidden])');
    await page.goto(`http://localhost:${server.port}/arenas/index.html`);
    await card.getByText('hall-of-the-tree').waitFor();
    await Joined.held(page, 'd', 60);
    await card.getByText('Try its light').waitFor();
    await page.keyboard.press('e');
    await card.getByText('Be a warrior?').waitFor();
    await page.keyboard.press('1');
    await card.getByText('Its light has gone into you.').waitFor();
    await Joined.held(page, 'a', 1900);
    await run.waitFor({ state: 'attached', timeout: 20000 });
    expect(await page.evaluate('window.kyrieHall.play.calling')).toBe('warrior');
    await run.getByText('You strike whoever is before you.').waitFor();
    await page.close();
  }, 60000);
});
