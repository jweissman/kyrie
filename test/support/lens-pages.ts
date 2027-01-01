import type { Locator, Page } from 'playwright-core';
import { Rail } from './rail';

// A lens shows four acts at a time (the owner, 16 November: never more than four, in any context). Where its acts do
// not fit, a thing is one row that focuses it, and a run of its alike acts one row in turn (the owner, 17 November: a
// riddle's words focused, never paged: LensFocused); only many things at hand still turn by a restrained "More…" row.
// A spec looks for an act as a player does: turning the pages and focusing each row that gathers others, until it is
// there, and coming back out of each focus that did not hold it.
export class LensPages {
  static readonly pager = '.glance .lens [data-action="lens-page"]';
  static readonly focus = '.glance .lens [data-action="focus"]';
  // Turns pages and focuses until the selector (or locator) has something on it; true if it has.
  static async seek(page: Page, find: string | (() => Locator), depth = 0): Promise<boolean> {
    const found = async () => (await (typeof find === 'string' ? page.locator(find) : find()).count()) > 0;
    for (let turns = 0; turns < 16; turns++) {
      if (await found()) { return true; }
      for (let i = 0; depth < 3 && i < await page.locator(LensPages.focus).count(); i++) {
        await page.locator(LensPages.focus).nth(i).click(); await page.waitForTimeout(60);
        if (await LensPages.seek(page, find, depth + 1)) { return true; }
        await LensPages.out(page);
      }
      const pager = page.locator(LensPages.pager);
      if (!await pager.count()) { return false; }
      const [at, of] = [Number(await pager.getAttribute('data-page')), Number(await pager.getAttribute('data-pages'))];
      await pager.click();
      // Round to the first page without finding it: done.
      if (at === of && turns > 0 && !await found()) { return false; }
    }
    return false;
  }
  // The places lens's mark: the compass, which is the places lens (Go) wherever it stands (Surfaces.lens; never among
  // the lenses folded behind the diamond: Surfaces.rail, SceneRail.Compass).
  static readonly compass = '.rail-mark.opens-go';
  // A way gone by the places lens, as a player goes it (CN-01): the lens turned on at the compass where it is not on
  // already (aria-expanded: a second press puts it away), out of any focus left standing to its first page, and its
  // pages turned and its things focused until the way there is on show; then taken. Where the lens does not hold it,
  // the error says what the lens holds (the browser lane had only timed out on the row, OR-8098).
  static async way(page: Page, click: (selector: string) => Promise<void>, place: string): Promise<void> {
    if (!await page.locator(Rail.on('go')).count()) { await click(LensPages.compass); }
    await page.locator('.glance .lens-places').first().waitFor({ state: 'attached', timeout: 5000 }).catch(() => undefined);
    await LensPages.top(page);
    const row = `.glance .lens :is([data-act="travel:${place}"], [data-act^="exit:${place}"]) >> nth=0`;
    if (!await LensPages.seek(page, row)) {
      throw new Error(`No way to ${place} in the places lens: ${await LensPages.said(page)}`);
    }
    await click(row);
    // One that asks again before it is gone (into a band that could fell whoever plays) is chosen again, as a player
    // who has read what it risks, and as MonoDriver.pick does: pressed once, it had left three walks standing before
    // the nest they said they were in.
    if (await LensPages.armed(page, place) && await LensPages.seek(page, row)) { await click(row); }
  }
  private static armed(page: Page, place: string): Promise<boolean> {
    return page.evaluate(ways => {
      const { armed } = (window as unknown as { kyrieMono: { inspect(): { armed?: string } } }).kyrieMono.inspect();
      return !!armed && ways.some(way => armed.startsWith(way));
    }, [`travel:${place}`, `exit:${place}`]);
  }
  // Out of every focus of the lens on show, to its first level.
  static async top(page: Page): Promise<void> {
    for (let n = 0; n < 4 && await page.locator('.glance .lens[data-focus]').count(); n++) { await LensPages.out(page); }
  }
  // What the lens on show holds, for an error: its focus, its page and its rows' acts.
  static said(page: Page): Promise<string> {
    return page.evaluate(() => {
      const lens = document.querySelector<HTMLElement>('.glance .lens');
      const marks = [...document.querySelectorAll<HTMLElement>('.rail-mark.opens-go')]
        .map(e => `${e.className}[${e.getAttribute('aria-expanded') ?? ''}${e.hasAttribute('disabled') ? ' disabled' : ''}]`);
      const mode = document.querySelector<HTMLElement>('[data-mode]')?.dataset.mode ?? '';
      const lensing = JSON.stringify((window as unknown as { kyrieMono: { inspect(): { lensing?: unknown } } })
        .kyrieMono.inspect().lensing ?? null);
      const menu = [...document.querySelectorAll<HTMLElement>('[data-region="do"] [class]')].slice(0, 8)
        .map(e => e.className).join(' / ');
      if (!lens) {
        return `no lens on show (mode ${mode}; marks ${marks.join(', ')}; glance ${!!document.querySelector('.glance')};`
          + ` lensing ${lensing}; drawn ${menu})`;
      }
      const rows = [...lens.querySelectorAll<HTMLElement>('[data-act], [data-action]')]
        .map(e => `${e.dataset.act ?? e.dataset.action ?? ''} "${(e.textContent ?? '').trim().slice(0, 40)}"`);
      return `${lens.className} focus=${lens.dataset.focus ?? ''}: ${rows.join(' | ')}`;
    });
  }
  // Out of a focus, a level: its "Leave it for now", or the Escape key.
  static async out(page: Page): Promise<void> {
    const leave = page.locator('.glance .lens [data-action="defocus"]');
    // Escape only within a focus: at the lens's first level it puts the whole lens away.
    if (await leave.count()) { await leave.click(); }
    else if (await page.locator('.glance .lens[data-focus]').count()) { await page.keyboard.press('Escape'); }
    await page.waitForTimeout(60);
  }
  // Turns pages until the lens says something matching the text.
  static async seekText(page: Page, text: RegExp): Promise<boolean> {
    return LensPages.seek(page, `.glance .lens:text-matches("${text.source.replace(/"/g, '\\"')}", "${text.flags}")`);
  }
  // The acts of every page of the lens, and of every focus within it, in order (round once, back to where it began).
  static async every(page: Page, each: () => Promise<void>, depth = 0): Promise<void> {
    const pager = page.locator(LensPages.pager);
    const pages = await pager.count() ? Number(await pager.getAttribute('data-pages')) : 1;
    for (let at = 0; at < pages; at++) {
      await each();
      for (let i = 0; depth < 3 && i < await page.locator(LensPages.focus).count(); i++) {
        await page.locator(LensPages.focus).nth(i).click(); await page.waitForTimeout(60);
        await LensPages.every(page, each, depth + 1);
        await LensPages.out(page);
      }
      if (pages > 1) { await page.locator(LensPages.pager).click(); }
    }
  }
}
