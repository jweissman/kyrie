import type { Page } from 'playwright-core';
import { LensFocus } from '../../src/frame/lens-focus';
import { Rail } from './rail';

// The place at rest is one menu (OR-1490): its four, and with every lens out (OR-8629) nothing turned on from them
// (doc/design/menu-items.md rule 4: the default view has no More…), the rest a lens away; where no lens is out (the
// pitch dark), the rest of the scene's rows a page at a time, turned on by the question's control (PlaceQuestion); the
// way back the × in the corner (WayOut) and the company's own rows the person lens's page, on the rail (OR-8198).
// A spec looks for a row there as a player does, back to the first page, then turning any pages on, then through each
// lens; true once the selector has something on it, false where none holds it.
interface Asking {
  page: Page; settle(): Promise<unknown>;
  inspect(): Promise<{ asked?: { id: string; drawnAs?: string; command?: string }[]; asking?: string;
    elsewhere?: { id: string; label: string }[] }>;
}
export class PlacePages {
  static readonly more = '[data-choice="place:more"]';
  // The way back as it turns a page: the × in the corner (WayOut; on the first page inside a site the way the company
  // came, place:came, is an act that moves it, never pressed in seeking).
  static readonly back = '[data-control="page-away"][data-action="place:back"]';
  static readonly backable = PlacePages.back;
  static readonly came = 'place:came';
  // The person lens (OR-8198), the company's own page, given from the first page.
  static readonly self = '[data-choice="place:self"]';
  static readonly kind = '[data-choice^="place:kind:"]';
  static readonly turn = `${PlacePages.more}, ${PlacePages.back}, ${PlacePages.self}, ${PlacePages.kind}`;
  // The most pages turned in seeking, past any place's chain of pages (Iscoed's green: twelve, and its own three).
  static readonly most = 24;
  // A talk's pages turned (Something else…) till one shows this, if any does.
  static async talk(by: { click(s: string): Promise<unknown>; settle(): Promise<unknown> }, page: Page, shown: string) {
    const more = '[data-action="more-talk"]', has = async (s: string) => await page.locator(s).count() > 0;
    for (let n = 0; n < 12 && !await has(shown) && await has(more); n++) { await by.click(more); await by.settle(); }
  }
  static async seek(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    // Back to the first page. A page for each kind, each kind's rows paging within it (PlaceRest.turned, the lead's
    // call of 10 December), so a town's green runs to a dozen pages (its people nine pages on, the old woman's riddle
    // after them on the tenth: OR-7120), more than the eight this had turned when the kinds were folded (OR-1495).
    if (!await page.locator(find).count()) { await PlacePages.unlensed(page, settle); }
    const back = page.locator(PlacePages.backable);
    for (let turns = 0; turns < PlacePages.most && !await page.locator(find).count() && await back.count(); turns++) {
      await back.click(); await settle();
    }
    for (let turns = 0; turns < PlacePages.most; turns++) {
      if (await page.locator(find).count()) { return true; }
      // A kind folded into pages of its own (OR-1495), opened where it may hold what is sought.
      const kind = page.locator(PlacePages.kind);
      for (let i = 0; i < await kind.count(); i++) {
        await kind.nth(i).click(); await settle();
        if (await PlacePages.kindHolds(page, find, settle)) { return true; }
      }
      const more = page.locator(PlacePages.more);
      if (!await more.count()) {
        return await PlacePages.lensed(page, find, settle) || PlacePages.yours(page, find, settle);
      }
      await more.click(); await settle();
    }
    return false;
  }
  // A lens left on is kept from place to place (LensHeld, OR-8539) and shows its own rows in place of the four: put
  // away first, as a player does by the corner's × (the hour's walk had stood at the churchyard with the talk lens on,
  // the door's row on no page it turned).
  private static async unlensed(page: Page, settle: () => Promise<unknown>): Promise<void> {
    if (await page.locator(Rail.away).count()) { await Rail.rest(page); await settle(); }
  }
  // Through each lens on the rail (the places, what is at hand, the waits, who is here), its own pages turned (its
  // More…), left open where it holds what is sought, put away where it does not.
  static readonly lenses = ['go', 'look', 'wait', 'talk'] as const;
  private static async lensed(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    for (const lens of PlacePages.lenses) {
      const mark = `.rail-mark.opens-${lens}`;
      if (!await Rail.has(page, mark)) { continue; }
      await Rail.open(page, lens).catch(() => undefined); await settle();
      for (let turns = 0; turns < 8; turns++) {
        if (await page.locator(find).count()) { return true; }
        const more = page.locator('[data-action="lens-page"]');
        if (!await more.count()) { break; }
        await more.click(); await settle();
      }
      await PlacePages.unlensed(page, settle);
    }
    return false;
  }
  // Where a row of the place's question is drawn, its pages turned from the first and each row that asks (a box's look,
  // "More to do here…", how long to wait) pressed once, as a player looks for it; none where no page comes to it. The
  // wand in a rotted pack was behind the pack, on the second page, and had been said to be drawn nowhere (OR-14061).
  static async behind(by: Asking, id: string): Promise<string | undefined> {
    const { page } = by, tried = new Set<string>();
    const press = async (s: string) => { await page.locator(s).click(); await by.settle(); };
    await PlacePages.unlensed(page, () => by.settle());
    const back = page.locator(PlacePages.back), more = page.locator(PlacePages.more);
    while (await back.count()) { await press(PlacePages.back); }
    for (let n = 0; n < PlacePages.most * 2; n++) {
      const { asked = [], asking } = await by.inspect(), row = asked.find(r => r.id === id || r.drawnAs === id);
      const at = (r: { id: string; drawnAs?: string }) => '.intentions '
        + `:is([data-choice="${r.id}"], [data-choice="${r.drawnAs ?? r.id}"]) >> visible=true >> nth=0`;
      if (row) { return at(row); }
      const asks = asked.find(r => r.command?.startsWith('focus:ask:') && !tried.has(r.id));
      // What is asked in place of the four has pages of its own, each turned to once, and then is gone back from.
      const view = `${asking}:${asked.map(r => r.id).join()}`, turned = !!asking && tried.has(view);
      if (asks) { tried.add(asks.id); await press(at(asks)); }
      else if (await more.count() && !turned) { tried.add(view); await press(PlacePages.more); }
      else if (asking) { await press(PlacePages.back); } else { break; }
    }
    return PlacePages.inLens(by, id);
  }
  // Where the rest is a lens away, on its pages: the row itself, the one act that stands there for a thing's look, or
  // what the thing's own row there turns to (its acts, a page at a time, and a run of them alike, which is one row of
  // them that is turned to in its turn: the three discs of a stone box, OR-14269).
  private static async inLens(by: Asking, id: string): Promise<string | undefined> {
    const { page } = by, settle = () => by.settle(), thing = id.replace(/#look$|\/.*$/, '');
    const drawn = id.endsWith('#look') ? `:is([data-choice="${id}"], [data-choice^="${thing}/"])` : `[data-choice="${id}"]`;
    const row = `.intentions ${drawn} >> visible=true`, opener = `.intentions [data-choice$="focus:thing:${thing}"]`;
    const label = (await by.inspect()).elsewhere?.find(r => r.id === id)?.label ?? '';
    const more = page.locator('[data-action="lens-page"]');
    const has = async (s: string) => await page.locator(s).count() === 1;
    if (!await PlacePages.lensed(page, `.intentions ${drawn}, ${opener}`, settle)) { return undefined; }
    if (!await has(row) && await has(opener)) { await page.click(opener); await settle(); }
    for (let n = 0; n < PlacePages.most && !await has(row); n++) {
      const run = await PlacePages.run(page, thing, label);
      if (run) { await run.click(); } else if (await more.count()) { await more.click(); } else { break; }
      await settle();
    }
    return await has(row) ? row : undefined;
  }
  // The row drawn that turns to a thing's acts alike, where the act of this label is one of them (LensFocus.alike: the
  // stem after the thing's own key; an act elsewhere is called by its thing first, "The stone box: turn the disc…").
  private static async run(page: Page, thing: string, label: string) {
    const rows = page.locator(`.intentions [data-choice*="focus:thing:${thing}|"] >> visible=true`);
    const stems = await rows.evaluateAll(es => es.map(e => (e as HTMLElement).dataset.choice!.split('|').at(-1)!));
    const at = stems.findIndex(s => LensFocus.stem(label).toLowerCase().endsWith(s.toLowerCase()));
    return at < 0 ? undefined : rows.nth(at);
  }
  // Whether a page past the four has a thing's acts as rows and not its look (Gathering: each where there is room,
  // OR-11130), turned to and left up: the fallen prop's, once the turn to the rest had its row's place (OR-13763).
  // A player there has it open, with nothing to look at first.
  // False on a page that has the look itself, and with no page turned where the first has either.
  static async spread(by: { page: Page; settle(): Promise<unknown> }, look: string): Promise<boolean> {
    if (!look.endsWith('#look')) { return false; }
    const { page } = by, rows = page.locator('.intentions [data-choice]'), thing = look.replace(/#look$/, '/');
    const here = () => rows.evaluateAll((es, [l, t]) => es.map(e => (e as HTMLElement).dataset.choice!)
      .filter(id => id === l || id.startsWith(t!)), [look, thing]);
    for (let turns = 0, on = await here(); turns < PlacePages.most; turns++, on = await here()) {
      if (on.length) { return turns > 0 && !on.includes(look); }
      const more = page.locator(PlacePages.more);
      if (!await more.count()) { return false; }
      await more.click(); await by.settle();
    }
    return false;
  }
  // At the end of the place's pages, the person lens's own (OR-8198).
  static async yours(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    // A lens, gathered with the others behind the diamond where two or more are offered (OR-8296): taken up first, as a
    // player does (Rail.click), never pressed unseen.
    const self = `${PlacePages.self}:not(.pressed)`;
    if (!await Rail.has(page, self)) { return false; }
    await Rail.click(page, self); await settle();
    for (let turns = 0; turns < 4; turns++) {
      if (await page.locator(find).count()) { return true; }
      const more = page.locator(PlacePages.more);
      if (!await more.count()) { return false; }
      await more.click(); await settle();
    }
    return !!await page.locator(find).count();
  }
  // Through a kind's own pages until it is there, else back, page by page, to the page its row stands on.
  private static async kindHolds(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    let on = 0;
    for (; on < 12; on++) {
      if (await page.locator(find).count()) { return true; }
      const more = page.locator(PlacePages.more);
      if (!await more.count()) { break; }
      await more.click(); await settle();
    }
    for (let i = 0; i <= on && await page.locator(PlacePages.back).count(); i++) {
      await page.locator(PlacePages.back).click(); await settle();
    }
    return false;
  }
}
