/// <reference lib="dom" />
import type { Page } from 'playwright-core';

// The Spectrum walked as a player walks it (test/spectrum-browser, scripts/spectrum-sheets): a row taken by its number
// on the keys or by a tap; the opening read through; and from the first scene to the stair under the fallen stones,
// the way that reads nearest the barrow, else leave a talk, else a way not yet taken (toTheStair).
export interface ZxWalkRow { n: number; text: string; gold: boolean }
export class ZxWalk {
  constructor(readonly page: Page, readonly touch: boolean) {}
  // A row taken by its number, as the keys take it, or by a tap on it.
  async take(n: number) {
    if (this.touch) { await this.page.locator(`.zx-row[data-n="${n}"]`).first().tap(); }
    else { await this.page.keyboard.press(String(n)); }
  }
  template(): Promise<string | null> { return this.page.locator('.zx').first().getAttribute('data-template'); }
  rows(): Promise<ZxWalkRow[]> {
    return this.page.locator('.zx-row').evaluateAll(els => els.map(e => ({ n: Number(e.getAttribute('data-n')),
      text: e.querySelector('.zx-words')?.textContent ?? '', gold: !!e.querySelector('.tone-gold') })));
  }
  place(): Promise<string> {
    return this.page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): { place?: { name: string } } } })
      .kyrieMono.inspect().place?.name ?? '');
  }
  // The opening read through, once the country is drawn: each page's one way on, the meeting answered by its first
  // answer, until the first scene.
  async opening(each?: (i: number) => Promise<void>) {
    for (let i = 0; i < 16; i++) {
      // A meeting on the road stood up to may come to blows: the fight is play's, as the first scene is.
      await this.page.waitForSelector('.zx:is([data-template="scene"], [data-template="fight"]), .zx[data-template="page"] .zx-row',
        { timeout: 120000 });
      if (await this.page.locator('.zx:is([data-template="scene"], [data-template="fight"])').count()) { return; }
      await each?.(i);
      await this.page.waitForTimeout(1600);
      if (await this.page.locator('.zx[data-template="page"] .zx-row').count()) { await this.take(1); }
    }
  }
  static readonly ways = [/stair under|down to the stair/i, /fallen stones/i, /old ride/i, /old woods/i];
  // A row that takes the company somewhere (a way, never Yourself, a wait or a page of its own).
  static way(text: string): boolean { return /^(To|Out to|Down|Up|Into|Back to|Across)\b/i.test(text); }
  // From the first scene to the stair: the stair's way where it is offered, else the way that reads nearest the barrow
  // (its aim taken up as a player would), else leave a talk, else a way not yet taken from here (the town's heart
  // first), else the ways' own page, else back. A fresh country's first place is anyone's (the road in, a store: since
  // every new life began in the oubliette, a walk with no stock opening drawn begins in a country never seen, OR-8672),
  // so the walk finds the stones from wherever it stands, each way from each place tried once.
  // each: called as each page is come to (a contact sheet's picture of it).
  async toTheStair(each?: (i: number, template: string) => Promise<void>): Promise<string[]> {
    const seen: string[] = [], tried = new Set<string>();
    for (let i = 0; i < 32; i++) {
      await this.page.waitForSelector('.zx:not([aria-busy]) .zx-row', { timeout: 60000 });
      const place = await this.place(), rows = await this.rows(), template = await this.template();
      seen.push(template ?? '');
      await each?.(i, template ?? '');
      if (/stair/i.test(place)) { return seen; }
      const fresh = (r: ZxWalkRow) => !tried.has(`${place}|${r.text}`);
      const pick: ZxWalkRow = ZxWalk.ways.map(w => rows.find(r => w.test(r.text) && fresh(r))).find(Boolean)
        ?? rows.find(r => template === 'talk' && /leave/i.test(r.text))
        ?? rows.find(r => ZxWalk.way(r.text) && /market|road into|green|square/i.test(r.text) && fresh(r))
        ?? rows.find(r => ZxWalk.way(r.text) && fresh(r))
        ?? rows.find(r => /^Ways/.test(r.text) && fresh(r))
        ?? rows.find(r => /^(The way back|Back)$/.test(r.text))
        ?? rows[0]!;
      tried.add(`${place}|${pick.text}`);
      await this.take(pick.n);
      await this.page.waitForTimeout(900);
    }
    return seen;
  }
  // Each row hovered in turn, and every row's box read before and after: what moved, by the hovered row's words (the
  // owner, 29 November: a row's words shown on hover grew the page under it, moved the row from under the pointer and
  // flickered for ever). selector: the rows (the Spectrum's by default; the painted page's buttons for its check);
  // measured: what is read before and after (the rows themselves by default; the fight's regions for its check).
  async steady(selector = '.zx-row', measured = selector): Promise<string[]> {
    const boxes = () => this.page.locator(measured).evaluateAll(els => els.map(e => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
    }));
    const moved: string[] = [], n = await this.page.locator(selector).count();
    for (let i = 0; i < n; i++) {
      await this.page.mouse.move(0, 0);
      await this.page.waitForTimeout(60);
      const before = await boxes(), row = this.page.locator(selector).nth(i);
      if (!await row.isVisible()) { continue; }
      await row.hover({ timeout: 2000 }).catch(() => undefined);
      await this.page.waitForTimeout(120);
      const after = await boxes();
      if (after.join('|') !== before.join('|')) { moved.push((await row.textContent())?.trim() ?? `row ${i}`); }
    }
    await this.page.mouse.move(0, 0);
    return moved;
  }
  // Each painting filtered, and drawn.
  async filtered(): Promise<{ src: string; ms: number; filter: number }[]> {
    return (await this.page.evaluate(() => (window as unknown as { kyrieMono: { spectrum(): {
      timings: { src: string; ms: number; filter: number }[] } } }).kyrieMono.spectrum())).timings;
  }
}
