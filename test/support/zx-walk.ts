/// <reference lib="dom" />
import type { Page } from 'playwright-core';

// The Spectrum walked as a player walks it (test/spectrum-browser, scripts/spectrum-sheets): a row taken by its number
// on the keys or by a tap; the opening read through; and from the first scene to the stair under the fallen stones,
// the aim taken up, then its gold, else the way that reads nearest the barrow, else leave a talk, else on.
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
      await this.page.waitForSelector('.zx[data-template="scene"], .zx[data-template="page"] .zx-row', { timeout: 120000 });
      if (await this.page.locator('.zx[data-template="scene"]').count()) { return; }
      await each?.(i);
      await this.page.waitForTimeout(1600);
      if (await this.page.locator('.zx[data-template="page"] .zx-row').count()) { await this.take(1); }
    }
  }
  static readonly ways = [/stair under|down to the stair/i, /fallen stones/i, /old ride/i, /old woods/i];
  // From the first scene to the stair: the aim taken up (the brothers' errand), then its gold, else the way that reads
  // nearest the barrow, else leave a talk; else the next page of the question, its own before the Spectrum's.
  // each: called as each page is come to (a contact sheet's picture of it).
  async toTheStair(each?: (i: number, template: string) => Promise<void>): Promise<string[]> {
    const seen: string[] = [];
    // backing: turning back to the first page (Back, until there is none), as the question comes round no more.
    let taken = false, backing = false;
    for (let i = 0; i < 24; i++) {
      await this.page.waitForSelector('.zx:not([aria-busy]) .zx-row', { timeout: 60000 });
      const place = await this.place(), rows = await this.rows(), template = await this.template();
      seen.push(template ?? '');
      await each?.(i, template ?? '');
      if (/stair/i.test(place)) { return seen; }
      const aim: ZxWalkRow | undefined = taken ? undefined : rows.find(r => /old writing/i.test(r.text));
      taken ||= !!aim;
      const back = rows.find(r => /^Back$/.test(r.text));
      backing &&= !!back;
      const lead = aim ?? rows.find(r => r.gold) ?? ZxWalk.ways.map(w => rows.find(r => w.test(r.text))).find(Boolean)
        ?? rows.find(r => template === 'talk' && /leave/i.test(r.text));
      // The question's own pages before the Spectrum's: on by Something else…, and at the last of them back to the
      // first by Back (doc/design/four-controls.md), never into a kind's own pages (a fold of the company's own).
      const more: ZxWalkRow | undefined = backing ? undefined : rows.find(r => /Something else/.test(r.text));
      const pick: ZxWalkRow = lead ?? more ?? back ?? rows.at(-1)!;
      backing = !lead && pick === back;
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
