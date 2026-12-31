import type { Page } from 'playwright-core';

// The lenses, the compass and the map as a player meets them (OR-1084, OR-13798): rows of the menu behind the
// frame's mark, the lenses folded there under the row of what is on offer; over the map, marks of its own page. A spec
// opens the menu first, as a player does, takes the lenses up, presses, and puts the menu away. Every spec that opens
// a lens comes through here (or through MonoDriver.click, which does the same), so that what the specs prove is what a
// player can do.
export class Rail {
  static readonly folded = '.scene-rail[data-fold]:not(.unfolded)';
  // The lenses taken up from their row, where they are folded; nothing where they are not.
  static async unfold(page: Page, touch = false): Promise<void> {
    if (!await page.locator(Rail.folded).count()) { return; }
    if (touch) { await page.tap('[data-action="lenses"]'); } else { await page.click('[data-action="lenses"]'); }
    await page.waitForSelector('.scene-rail.unfolded .lenses-fold', { state: 'visible' });
  }
  // What the selector names, had by the menu: the menu opened, and its lenses taken up, where it is not on the page.
  // Whether the menu was opened for it, which whoever pressed it then puts away.
  static async reach(page: Page, selector: string, touch = false): Promise<boolean> {
    const seen = await page.locator(selector).first().isVisible().catch(() => false);
    if (!Rail.earnable.test(selector) || seen) { return false; }
    const shut = !await page.locator('.aside').count();
    await Rail.aside(page, true, touch);
    if (await Rail.within(page, selector)) { await Rail.unfold(page, touch); }
    return shut;
  }
  // The earned stage (compactification, OR-1245): the lenses, the map and the journal are earned in play (Surfaces),
  // so a spec that presses one of them, where it does not stand yet, has the company earn every surface first, as the
  // oracle does (kyrieMono.earn), rather than playing to the fourth level. Only where something is missing.
  static readonly earnable = new RegExp(['rail-mark', 'opens-(go|look|wait|talk)', 'data-action="(lenses|mode|compass)"',
    'data-control="map-mark"', 'data-view', 'data-choice="place:self"'].join('|'));
  // Whether the page or its menu has it, and it can be pressed there.
  static async has(page: Page, selector: string): Promise<boolean> {
    const opened = await Rail.reach(page, selector), there = await page.locator(selector).count() > 0;
    if (opened) { await Rail.aside(page, false); }
    return there;
  }
  // The same on the earned stage.
  static async offers(page: Page, selector: string): Promise<boolean> {
    await Rail.earned(page, selector);
    return Rail.has(page, selector);
  }
  static async earned(page: Page, selector: string): Promise<void> {
    if (!Rail.earnable.test(selector) || await page.locator(selector).count()) { return; }
    await Rail.aside(page, true);
    const there = await page.locator(selector).count();
    await Rail.aside(page, false);
    if (!there) { await Rail.earn(page); }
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
  // The hour and the day of it, which the menu says (OR-13798).
  static async hour(page: Page): Promise<{ hour: string; day: string }> {
    await Rail.aside(page, true);
    const said = await page.locator('.aside-when').evaluate(e => ({ hour: e.querySelector('b')?.textContent ?? '',
      day: [...e.childNodes].filter(n => n.nodeName !== 'B').map(n => n.textContent).join('') }));
    await Rail.aside(page, false);
    return said;
  }
  // The town or the floor the place is in, which the menu says too.
  static async where(page: Page): Promise<string> {
    await Rail.aside(page, true);
    const said = await page.locator('.aside-where').innerText();
    await Rail.aside(page, false);
    return said;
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
  // A press on what the selector names, by the menu where it is there.
  static async click(page: Page, selector: string, touch = false): Promise<void> {
    if (Rail.asided.test(selector)) { await Rail.inAside(page, selector, touch); return; }
    await Rail.earned(page, selector);
    const opened = await Rail.reach(page, selector, touch);
    if (touch) { await page.tap(selector); } else { await page.click(selector); }
    if (opened) { await Rail.aside(page, false, touch); }
  }
  // A lens open over the scene, as the scene says it.
  static on(lens?: 'talk' | 'go' | 'look' | 'wait'): string { return `.glance[data-on${lens ? `="${lens}"` : ''}]`; }
  // A lens opened from the menu: talk, go, look or wait; left as it is where it is open already (a second press on its
  // mark puts it away, and what the spec meant to press next was then gone from under it).
  static async open(page: Page, lens: 'talk' | 'go' | 'look' | 'wait'): Promise<void> {
    if (await page.locator(Rail.on(lens)).count()) { return; }
    await Rail.click(page, `.rail-mark.opens-${lens}`);
    await page.waitForSelector(Rail.on(lens), { state: 'attached' });
  }
  // The place at rest: the lens the player has on (kept from place to place, OR-8539) put away by the corner's ×, as a
  // player puts it away who wants the scene's own four.
  static readonly away = '[data-control="page-away"][data-action="lens:away"]';
  static async rest(page: Page): Promise<void> {
    if (!await page.locator(Rail.on()).count()) { return; }
    await page.click(Rail.away);
    await page.waitForSelector(Rail.on(), { state: 'detached' });
  }
}
