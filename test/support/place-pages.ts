import type { Page } from 'playwright-core';

// The place at rest is one menu (OR-1490): its four, then the rest of the scene's rows a page at a time, turned on by
// the question's control (the place's question: PlaceQuestion; doc/design/four-controls.md); the way back is the rail's
// back icon beside the compass and the company's own rows the person lens's page, both out of the four (OR-8198).
// A spec looks for a row there as a player does, back to the first page, then turning the pages on; true once the
// selector has something on it, false where no page holds it.
export class PlacePages {
  static readonly more = '[data-choice="place:more"]';
  // The way back as it turns a page (OR-8198): the rail's back icon (on the first page inside a site the way the
  // company came, place:came, an act that moves it, never pressed in seeking).
  static readonly back = '[data-choice="place:back"]';
  static readonly backable = PlacePages.back;
  // The person lens (OR-8198), the company's own page, given from the first page.
  static readonly self = '[data-choice="place:self"]';
  static readonly turn = `${PlacePages.more}, ${PlacePages.back}, ${PlacePages.self}`;
  static async seek(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    // Back to the first page (the pages after the four are few: OR-1495).
    const back = page.locator(PlacePages.backable);
    for (let turns = 0; turns < 8 && !await page.locator(find).count() && await back.count(); turns++) {
      await back.click(); await settle();
    }
    for (let turns = 0; turns < 8; turns++) {
      if (await page.locator(find).count()) { return true; }
      // A kind folded into pages of its own (OR-1495), opened where it may hold what is sought.
      const kind = page.locator('[data-choice^="place:kind:"]');
      for (let i = 0; i < await kind.count(); i++) {
        await kind.nth(i).click(); await settle();
        if (await PlacePages.kindHolds(page, find, settle)) { return true; }
      }
      const more = page.locator(PlacePages.more);
      if (!await more.count()) { return PlacePages.yours(page, find, settle); }
      await more.click(); await settle();
    }
    return false;
  }
  // At the end of the place's pages, the person lens's own (OR-8198).
  private static async yours(page: Page, find: string, settle: () => Promise<unknown>): Promise<boolean> {
    const self = page.locator(`${PlacePages.self}:not(.pressed)`);
    if (!await self.count()) { return false; }
    await self.click(); await settle();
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
