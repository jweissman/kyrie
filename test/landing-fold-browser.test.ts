/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The landing's column within the fold, its aims and all (FH-07; M20's E5: "the column still runs past the fold with
// the new aims", last seen in round 7). On the reference game's first town (the forest world s0, Streamhold), at a
// desk's 1280 by 800: the way in, its aim just given, and the landing at Streamhold. The page never scrolls; the told
// column holds the whole of what is told without cutting it (Scrolled.mark's reckoning: more than 4 px past what it
// shows); the aim, where it is said, is in view; and every row of the one menu stands inside the screen. Opt in with
// KYRIE_BROWSER=1.
class Fold {
  static async begin(page: Page) {
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed: 's0',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', backgroundId: 'soldier' }], opening: 'none' })})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
  }
  static async act(page: Page, command: string) {
    await page.evaluate(`window.kyrieMono.act(${JSON.stringify(command)}, ${JSON.stringify(command)})`);
    await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
    await page.waitForTimeout(400);
  }
  static read(page: Page) {
    return page.evaluate(() => {
      const doc = document.documentElement, col = document.querySelector<HTMLElement>('.focus .told-col');
      const rows = [...document.querySelectorAll<HTMLElement>('[data-menu] :is([data-act], [data-action], button)')]
        .filter(r => r.offsetParent !== null).map(r => r.getBoundingClientRect());
      const aim = document.querySelector<HTMLElement>('[data-id="aim"]');
      return { scroll: doc.scrollHeight > innerHeight + 1, col: !!col,
        cut: !!col && col.scrollHeight > col.clientHeight + 4, rows: rows.length,
        under: rows.filter(r => r.bottom > innerHeight + 0.5 || r.top < 0).length,
        aim: aim ? aim.getBoundingClientRect().bottom <= innerHeight + 0.5 : undefined };
    });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the landing\'s column, within the fold', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-landing-fold-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 600000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('holds the way in and the landing at Streamhold whole at 1280x800, the aim and every row in view', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=s0' });
    await Fold.begin(page);
    const way = await Fold.read(page);
    await Fold.act(page, 'exit:region__s1_green');
    const landing = await Fold.read(page);
    console.log(JSON.stringify({ way, landing }));
    for (const r of [way, landing]) {
      expect({ ...r, rows: r.rows > 0 }).toEqual({ scroll: false, col: true, cut: false, rows: true, under: 0,
        aim: r.aim === undefined ? undefined : true });
    }
    expect(errors).toEqual([]);
  }, 600000);
});
