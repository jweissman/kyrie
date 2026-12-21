/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The first opening's first minutes (OR-2320;
// doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28)): a warrior of the brothers'
// errand begun in the undercroft under s0's shrine, as the page begins a life asked for in it (kyrieMono.begin with
// the opening, as ?stock=undercroft asks), then played by the page's own rows as the gold leads (scripts/opening-
// beats.ts walks the same by the runner's offer): the dark, the light and the five things, the aim taken up, the
// novice asked along, the undercroft searched, the old way into the barrow, the old rat fought, the gear taken in the
// forecourt, and the orrery turning again. Each page pictured, and the page's milliseconds from Begin to it logged.
//   bun scripts/contact-sheets.ts --walks undercroft --sizes 1280x800,390x844
export class SheetUndercroft {
  static readonly begun = { campaign: 'world', seed: 's0', origin: 'order', opening: 'undercroft',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] };
  static readonly steps: readonly [string, string][] = [
    ['dark', 'The dark: one sentence heard, three acts by the senses'],
    ['light', 'A torch lit: the rat, the coin, the words, the trapdoor and the orrery'],
    ['aim', 'The undercroft\'s aim taken up: keep together, find the way out'],
    ['novice', 'The novice asked along, in his talk'],
    ['search', 'The undercroft searched: the old arch behind the benches'],
    ['barrow', 'Out by the old way, into the barrow: the old buck rat over its nest'],
    ['fought', 'The old rat fought: coins, and a brass tooth with the sun on it'],
    ['gear', 'The forecourt, and the orrery\'s gear in the rats\' runs'],
    ['back', 'Back by the old way to the undercroft, the gear carried'],
    ['orrery', 'The gear set: the orrery turning, astronomy, the Wandering Star']];
  private readonly began = performance.now();
  constructor(readonly page: Page, readonly d: MonoDriver, readonly cam: SheetCamera, readonly size: string) {}
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const w = new SheetUndercroft(page, driver, SheetWalks.camera(run, page, 'undercroft', driver),
      SheetWalks.label(run));
    for (const [name, caption] of SheetUndercroft.steps) {
      if (!await w.cam.step(name, caption, async () => { await w.act(name); w.at(name); })) { break; }
    }
    await page.close();
  }
  private at(said: string) {
    console.log(`  ${this.size} ${said}: ${Math.round(performance.now() - this.began)} ms from Begin`);
  }
  private async act(name: string): Promise<void> {
    const { page, d } = this;
    switch (name) {
      case 'dark':
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(SheetUndercroft.begun)})`);
        await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
        return d.settle();
      case 'light': return d.pick(c => /^light:.*torch/.test(c.id), 'a torch');
      case 'aim': return d.pick(c => c.id.startsWith('follow:'), 'the aim to take up');
      // Asked along at the row's press where it is titled so (OR-8017), else in his talk.
      case 'novice':
        await d.pick(c => c.id.endsWith('novice#talk'), 'the novice');
        if ((await d.inspect()).choices.some(c => c.label.startsWith('Ask'))) { await d.choose('Ask'); }
        return d.away();
      case 'search': return d.choose('Search');
      case 'barrow': return d.choose('Into the barrow');
      case 'fought':
        await d.pick(c => /brood\/0:Attack/.test(c.id), 'the old rat');
        if (await page.locator('.fight').count()) { await d.fight(); }
        return;
      // The gear's row, drawn as the taking within it, opens the gear to be looked at, where it is taken.
      case 'gear':
        await d.choose('To the forecourt');
        return this.within('ol.led [data-act] >> visible=true', 'Take');
      case 'back': await d.choose('To the long passage'); return d.choose('Out to the undercroft');
      case 'orrery': return this.within('[data-act="undercroftstormnight__orrery#look"] >> visible=true', 'Set');
      default: throw new Error(`no step ${name}`);
    }
  }
  // A thing's row pressed, and in its look, the act within it.
  private async within(row: string, act: string): Promise<void> {
    await MonoDriver.enter(this.page, row); await this.d.settle();
    const s = await this.d.inspect();
    if (s.mode === 'examine') { await this.d.choose(act); await this.d.away(); return; }
    // Asked in place of the four, in the one frame (OR-8669): the act among its rows, and the four come back.
    if (/#look$/.test(row.match(/data-act="([^"]+)"/)?.[1] ?? '') && s.asked?.some(c => c.label.startsWith(act))) {
      await this.d.choose(act);
    }
  }
}
