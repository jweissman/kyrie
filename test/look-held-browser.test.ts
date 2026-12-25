/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The menu's note held with the player's attention (the owner, 2 December: the encyclopedia note "should remain stable
// until the player directs their attention elsewhere. It should not flicker in and out because the pointer briefly
// leaves an element, an animation occurs or the underlying action list recomposes"; and the actions' rhythm, "moving
// between available actions, soft committing, committing, receiving feedback and transitioning into the next set of
// possibilities"; OR-7182). In a1's first town, painted, at a desk's size: the reserved line under the rows says the
// look of the row the hand is on; it stays said when the hand goes off the rows to the narration, and through the
// press and the engine's answer (the line had emptied as the stage went still under the hand, every press); on the
// next screen, the hand not moved, it says nothing of a row the hand was never brought to (it had said the look of the
// row that came under the still hand, which was not lit).
class Look {
  static line(page: Page) { return page.evaluate(() => document.querySelector('[data-look-line]')?.textContent ?? ''); }
  // A row of the menu with a second look, by its act.
  static async row(page: Page) {
    const act = await page.evaluate(() => [...document.querySelectorAll('[data-look-line]')].flatMap(l =>
      [...l.closest('ol, .answer, [role="menu"], .led')?.querySelectorAll('.choice-row[data-act]') ?? []])
      .find(r => r.querySelector('.row-label[aria-description]'))?.getAttribute('data-act'));
    expect(act).toBeTruthy();
    return page.locator(`.choice-row[data-act="${act}"]`).first();
  }
  // The line every frame from now until the screen has changed and settled a while, empty frames counted while the
  // press is answered (the stage busy).
  static frames(page: Page, ms: number) {
    return page.evaluate(long => new Promise<{ t: number; line: string; busy: boolean; still: boolean }[]>(done => {
      const out: { t: number; line: string; busy: boolean; still: boolean }[] = [], t0 = performance.now();
      const read = (t: number) => {
        out.push({ t: t - t0, line: document.querySelector('[data-look-line]')?.textContent ?? '',
          busy: !!document.querySelector('.stage[aria-busy]'), still: document.documentElement.dataset.still !== undefined });
        if (t - t0 < long) { requestAnimationFrame(read); } else { done(out); }
      };
      requestAnimationFrame(read);
    }), ms);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the menu\'s note held with attention', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-look-held-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });

  it('stays said off the rows and through a press, and says nothing the still hand was not brought to', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.click('[data-action="start"]');
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await page.waitForTimeout(1200);
    const row = await Look.row(page), box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
    // The row's own look, not that of a row the hand passed over on its way up to it (said for a frame: the hand comes
    // from the start's button, under the rows).
    // Its lines are drawn one after another, where the description holds them a line each.
    const own = (await row.locator('.row-label').getAttribute('aria-description'))!.replace(/\s+/g, ' ');
    await page.waitForFunction(look => document.querySelector('[data-look-line]')?.textContent?.startsWith(look), own);
    const said = await Look.line(page);
    // Off the rows, to the narration at the left: the line as it was.
    await page.mouse.move(120, box.y + box.height / 2, { steps: 6 });
    await page.waitForTimeout(400);
    expect(await Look.line(page)).toBe(said);
    // Back to the row and pressed: while it is answered the line is the row's still.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
    await page.waitForTimeout(300);
    const watched = Look.frames(page, 1500);
    await page.mouse.down(); await page.mouse.up();
    const frames = await watched, busy = frames.filter(f => f.busy);
    expect([busy.length > 0, busy.filter(f => f.line !== said).length]).toEqual([true, 0]);
    // The next screen, the hand where it was: nothing said of a row it was never brought to.
    const after = frames.filter(f => f.t > busy.at(-1)!.t && f.still);
    expect([after.length > 0, after.filter(f => f.line !== '').map(f => f.line.slice(0, 40)).slice(0, 2)]).toEqual([true, []]);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
});
