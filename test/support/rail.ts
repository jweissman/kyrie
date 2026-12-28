import type { Page } from 'playwright-core';

// The scene's rail as a player meets it (OR-1084): at rest its lenses are folded behind one diamond and cannot be
// pressed unseen, so a spec takes the diamond up first, as a player does, and then the lens; elsewhere, or with the
// lenses already out, it presses the lens at once. Every spec that opens a lens from the rail comes through here (or
// through MonoDriver.click, which does the same), so that what the specs prove is what a player can do.
export class Rail {
  static readonly folded = '.scene-rail[data-fold]:not(.unfolded)';
  // The lenses taken up from their diamond, where they are folded; nothing where they are not.
  static async unfold(page: Page, touch = false): Promise<void> {
    if (!await page.locator(Rail.folded).count()) { return; }
    if (touch) { await page.tap('[data-action="lenses"]'); } else { await page.click('[data-action="lenses"]'); }
    await page.waitForSelector('.scene-rail.unfolded .lenses-fold', { state: 'visible' });
  }
  // The earned stage (compactification, OR-1245): the lenses, the map and the journal are earned in play (Surfaces),
  // so a spec that presses one of them, where it does not stand yet, has the company earn every surface first, as the
  // oracle does (kyrieMono.earn), rather than playing to the fourth level. Only where something is missing.
  static readonly earnable = new RegExp(['rail-mark', 'opens-(go|look|wait|talk)', 'data-action="(lenses|mode|compass)"',
    'data-control="map-mark"', 'data-view'].join('|'));
  static async earned(page: Page, selector: string): Promise<void> {
    if (!Rail.earnable.test(selector) || await page.locator(selector).count()) { return; }
    await Rail.earn(page);
  }
  // Every surface earned, whatever stands: the map has no mark of its own to look for (its key, M, opens it only where
  // it is earned), and the diamond stands at rest whether or not anything is earned (OR-1084), so that looking for the
  // lenses' mark had left the map unearned and M doing nothing (OR-2018: every map spec waited out its limit).
  static async earn(page: Page): Promise<void> {
    await page.evaluate(() => (window as unknown as { kyrieMono: { earn(): Promise<void> } }).kyrieMono.earn());
    await page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
      .kyrieMono.inspect().pending, null, { timeout: 60000 });
  }
  // Whether what the selector names first stands among the folded lenses.
  static async within(page: Page, selector: string): Promise<boolean> {
    return page.locator(selector).first()
      .evaluate((e, f) => !!e.closest(`${f} .lenses-fold`), Rail.folded).catch(() => false);
  }
  // The party's aside (DR-382), whose faces and aim open their pages: unfolded by the frame's mark, and put away by it,
  // as a player does. A press on what is in it unfolds it first and leaves the scene its whole width after.
  static readonly mark = '[data-control="game-mark"]';
  static readonly asided = /aside:/;
  static async aside(page: Page, open: boolean, touch = false): Promise<void> {
    if (!!await page.locator('.aside').count() === open || !await page.locator(Rail.mark).count()) { return; }
    if (touch) { await page.tap(Rail.mark); } else { await page.click(Rail.mark); }
    await page.waitForSelector('.aside', { state: open ? 'visible' : 'detached' });
  }
  // The book opened by the aim in the aside, at the notes (or, with no journal, the character's sheet, which has the
  // aims): false where it opens nothing (in the dark, in a fight, with no aim held and no journal: OR-11561).
  static readonly book = '.aside [data-choice="aside:aim"]';
  // In a talk the menu has the talk's rows alone: with no aim to press, the character's face is (talking).
  // For what is carried (pack), in a talk, by the face first: the way back from the page of aims is to the talk it was
  // opened over (OR-12959), not to the character's menu.
  static async read(page: Page, talking = false, pack = false): Promise<boolean> {
    return (pack && talking && await Rail.opened(page, Rail.face)) || await Rail.opened(page, Rail.book)
      || (talking && await Rail.opened(page, Rail.face));
  }
  // The first of the party's faces, which opens that one's own page wherever no fight is on: in a talk too.
  static readonly face = '.aside button.aside-who';
  static async opened(page: Page, what: string, touch = false): Promise<boolean> {
    await Rail.aside(page, true, touch);
    const there = await page.locator(what).count() > 0;
    if (there) { await page.locator(what).first().click(); }
    await Rail.aside(page, false, touch);
    return there;
  }
  private static async inAside(page: Page, selector: string, touch: boolean): Promise<void> {
    await Rail.aside(page, true, touch);
    if (touch) { await page.tap(selector); } else { await page.click(selector); }
    await Rail.aside(page, false, touch);
  }
  // A press on what the selector names, the lenses unfolded first where it is among them, or the aside.
  static async click(page: Page, selector: string, touch = false): Promise<void> {
    if (Rail.asided.test(selector)) { await Rail.inAside(page, selector, touch); return; }
    await Rail.earned(page, selector);
    if (await Rail.within(page, selector)) { await Rail.unfold(page, touch); }
    if (touch) { await page.tap(selector); } else { await page.click(selector); }
  }
  // A lens opened from the rail: talk, go, look or wait; left as it is where it is open already (a second press on its
  // mark puts it away, and what the spec meant to press next was then gone from under it).
  static async open(page: Page, lens: 'talk' | 'go' | 'look' | 'wait'): Promise<void> {
    const mark = `.rail-mark.opens-${lens}`;
    if (await page.locator(`${mark}:is([aria-pressed="true"], [aria-expanded="true"])`).count()) { return; }
    await Rail.click(page, mark);
    await page.waitForSelector(`${mark}:is([aria-pressed="true"], [aria-expanded="true"])`, { state: 'visible' });
  }
  // The place at rest: the lens the player has on (kept from place to place, OR-8539) put away by its own mark, as a
  // player puts it away who wants the scene's own four.
  static readonly on = '.rail-mark:is(.opens-go, .opens-look, .opens-wait)[aria-expanded="true"]';
  static async rest(page: Page): Promise<void> {
    if (!await page.locator(Rail.on).count()) { return; }
    await Rail.click(page, `${Rail.on} >> nth=0`);
    await page.waitForSelector(Rail.on, { state: 'detached' });
  }
}
