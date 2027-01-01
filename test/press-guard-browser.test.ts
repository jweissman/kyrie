/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';

// A press is taken once, on the screen it was made on (the interaction research, IG-17 and IG-18). At a laptop's 1280
// by 800, with keys and a mouse, on the road into the kite's first town:
// - Enter held on a focused row does its act once (held, it had talked to the wagoner and then said the first reply and
//   another, unread: the browser's repeat clicking whatever was focused next);
// - a press begun in a conversation and let go after it has ended does nothing in the place;
// - the next screen lights nothing under a hand that has not moved, and lights the row as soon as the hand moves.
class Sent {
  // The engine's commands, counted where the page hands them to its worker.
  static readonly script = () => {
    const w = window as unknown as { __sent: string[] };
    w.__sent = [];
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, m: { request?: { kind: string } }, ...rest: never[]) {
      if (m?.request && ['perform', 'fight', 'travel', 'unbind'].includes(m.request.kind)) { w.__sent.push(m.request.kind); }
      return post.call(this, m, ...rest);
    } as typeof post;
  };
  static count(page: Page) { return page.evaluate(() => (window as unknown as { __sent: string[] }).__sent.length); }
  static idle(page: Page) {
    return page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
      .kyrieMono.inspect().pending, null, { timeout: 60000 });
  }
  static selected(page: Page) {
    return page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): { selected?: string } } })
      .kyrieMono.inspect().selected);
  }
  // This row's ground, read once any change to it has run its course (a row's ground eases over --quick). Whether it is
  // lit is read against its own ground at rest, never another row's: a row the four lead with in gold has a ground of
  // its own, and the talk's row had been read lit beside a quiet one whenever the page led with it (OR-8720's flake).
  static async ground(page: Page, selector: string) {
    await page.waitForTimeout(300);
    return page.evaluate(sel => getComputedStyle(document.querySelector(sel)!).backgroundColor, selector);
  }
  static async over(page: Page, selector: string) {
    const b = (await page.locator(selector).first().boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a press is taken once, on its own screen', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  // Gamel, who stays: whoever may be hired is first on the page now, and the talk with one who joins ends with it
  // (OR-12987).
  const talk = ':is([data-act="howe__clerk#talk"], [data-act^="talk_to(howe__clerk"])',
    leave = ':is([data-act$="#leave"], [data-act="talk:leave"], [data-control="page-away"])';
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-press-'));
    await SiteBuild.site(site);
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('by a held key, across a change of screen, and under a still hand', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(`(${Sent.script.toString()})()`);
    const page = await context.newPage(), errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`file://${join(site, 'mono.html')}?world=kite&render=painted`);
    // A scripted life (MonoBrowser.scripted): kite's life made at creation comes from its approach, drawn by who it is
    // (OR-8740's re-roll, names-1219), so the first talk and its leave are a scripted life's, which stand still.
    await MonoBrowser.scripted(page, 'kite');
    if (await page.locator('[data-action="put-away-map"]').count()) {
      await page.click('[data-action="put-away-map"]'); await Sent.idle(page);
    }
    // Enter held on the talk: one command, however many times the key repeats. Talked to once and left, the wagoner is
    // talked to again by a row of the place's own; focused, Enter held on it (the repeats had gone on to the
    // conversation's first reply and another).
    await page.click(talk); await Sent.idle(page); await page.click(leave); await Sent.idle(page);
    let before = await Sent.count(page);
    // Since the four lead with the aim's gold and fill only with what has a reason (18 November: gold first, AT-01),
    // the wagoner left is not among them: his row is under Talk on the rail.
    if (!await page.locator(talk).count()) { await Rail.click(page, '.rail-mark.opens-talk'); await Sent.idle(page); }
    before = await Sent.count(page);
    await page.locator(talk).first().focus();
    for (let k = 0; k < 10; k++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
    await page.keyboard.up('Enter'); await Sent.idle(page); await page.waitForTimeout(300);
    expect(await Sent.count(page) - before).toBe(1);
    expect(await page.locator(leave).count()).toBe(1);
    // A press begun on a reply and let go once the leave (Escape, the ×'s own key) has ended the conversation: nothing
    // more done.
    await Sent.over(page, '.talk .replies .choice-row'); await page.mouse.down();
    before = await Sent.count(page);
    await page.keyboard.press('Escape'); await Sent.idle(page); await page.waitForTimeout(200);
    await page.mouse.up(); await page.waitForTimeout(400); await Sent.idle(page);
    expect(await Sent.count(page) - before).toBe(1);
    // The place came back under a hand that has not moved: a row under it (its hover forced, wherever the hand rests)
    // is not lit; nor once the hand moves, a hover being shown nowhere (the owner, 18 November, OR-97).
    // The row, not the likeness the four draw for the same talk (a portrait, which has no ground of its own: the
    // first of the selector had been it since likenesses joined the four, and was read lit beside the rows' tint).
    expect(await page.evaluate(() => document.documentElement.dataset.still)).toBe('');
    // Any row the place leads with: whoever was just spoken to need not be one.
    const row = '.choice-row[data-act]';
    expect(await page.locator(row).count()).toBeGreaterThan(0);
    const cdp = await context.newCDPSession(page), { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: row });
    await cdp.send('CSS.enable'); await cdp.send('DOM.enable');
    const rest = await Sent.ground(page, row);
    await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
    expect(await Sent.ground(page, row)).toBe(rest);
    // The hand moves off it: its hover is a real hand's again (the forced state let go, as a hand leaving lets it go),
    // and the row it left is not lit; under a hand, a row's ground is deeper since hover came back (OR-8093).
    await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
    await page.mouse.move(40, 40, { steps: 2 }); await page.mouse.move(60, 52, { steps: 2 });
    expect(await Sent.ground(page, row)).toBe(rest);
    expect(errors).toEqual([]);
    await context.close();
  }, 300000);

  // The Spectrum's light, which Enter takes (OR-11880; the impatient presser of 26 December: "The lit one is again the
  // last ("Time ›"): Enter-mashing would open Time, not the goal"): the hand rests where the last row stood as the
  // first is taken by its key, and what is drawn under it is not lit; it lights the row it is on once it moves.
  it('and lights no row of the Spectrum that is drawn under it', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`file://${join(site, 'mono.html')}?world=kite&render=spectrum`);
    await MonoBrowser.scripted(page, 'kite');
    const light = () => page.locator('.zx-row.lit').getAttribute('data-n');
    // Someone spoken to, asked and left, and the place again: a row then stands under the hand.
    let under: string | null = null;
    for (let n = 0; n < 6 && !Number(under); n++) {
      await Sent.over(page, 'li:last-child > .zx-row'); await page.waitForTimeout(100);
      const box = (await page.locator('li:last-child > .zx-row').boundingBox())!;
      expect(await page.evaluate(() => document.documentElement.dataset.still)).toBeUndefined();
      const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
      await page.keyboard.press('1');
      // Answered: by the page's own word that the screen changed (PressGuard.rest), never by its rows, which someone
      // asked to go on may leave as they were: three rows had been waited on for five minutes (OR-14171).
      await page.waitForFunction(() => document.documentElement.dataset.still !== undefined, null, { timeout: 30000 });
      await Sent.idle(page); await page.waitForTimeout(200);
      under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('.zx-row')
        ?.getAttribute('data-n') ?? null, at);
      expect(await light()).toBe('1');
      if (Number(under) < 2) { under = null; continue; }
      await page.mouse.move(at[0] + 9, at[1], { steps: 3 }); await page.waitForTimeout(200);
      expect(await light()).toBe(under);
    }
    expect(Number(under)).toBeGreaterThan(1);
    await context.close();
  }, 300000);
});
