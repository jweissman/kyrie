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
  // Out of a talk by the cross in the console line, where no row of it is the leave (TalkAsked.dismiss, DR-332).
  async away(): Promise<boolean> {
    const cross = this.page.locator('[data-control="rail-mark"][data-action$="leave"]').first();
    if (!await cross.count()) { return false; }
    await cross.click();
    await this.page.waitForTimeout(900);
    return true;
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
  // From the first scene to the stair: the stair's way where it is offered, else the way that reads nearest the barrow,
  // else the way the page leads with (its gold: the life's reason leads every life to the deep, as the gold-follower
  // walks it; its aim taken up as a player would), else leave a talk, else a way not yet taken from here (the town's
  // heart first), else the ways' own page, else back. A fresh country's first place is anyone's (the road in, a store:
  // a walk begun with no country named begins in one never seen,
  // OR-8672), so the walk finds the deep from wherever it stands, each row from each place tried once (the walk had
  // wandered Riverkeep's ford, lanes and Hall for its 32 steps, never led: OR-8748). Read apart from the page (pick),
  // so that a headless walk takes the same rows from the engine's frames (World › Gold to the deep:
  // test/features/world/gold-to-the-deep).
  // The page draws four rows at most (More… for the rest, the ways on a page of their own), where the headless walk
  // reads them all: where the stair's own way is not on the page, its next page and its ways are read first, once from
  // each place, before anything else is taken (the reference life's walk had followed its gold into Finnan's house and
  // stood there, its way to the old woods unread on the ways' page; and come to the fallen stones, gone on to the
  // charcoal-burners' clearing, the way down to the stair on the ways' page: OR-7129).
  // each: called as each page is come to (a contact sheet's picture of it). walked: each place and the row taken there.
  readonly walked: string[] = [];
  // The hints under the rows that ended in the middle of who may be met on the way, more said before it: that is let
  // go whole (SaidRoom.useWhole; OR-12679).
  readonly cut: string[] = [];
  private async hinted() {
    this.cut.push(...await this.page.locator('.zx-said-now').evaluateAll(els => els
      .filter(e => e.scrollHeight > e.clientHeight + 1 && / · A companion: /.test(e.textContent))
      .map(e => e.textContent)));
  }
  async toTheStair(each?: (i: number, template: string) => Promise<void>): Promise<string[]> {
    const seen: string[] = [], tried = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await this.page.waitForSelector('.zx:not([aria-busy]) .zx-row', { timeout: 60000 });
      const place = await this.place(), rows = await this.rows(), template = await this.template();
      seen.push(template ?? '');
      await this.hinted();
      await each?.(i, template ?? '');
      if (ZxWalk.stair(place)) { return seen; }
      // A talk with nothing gold in it is left.
      const led = template !== 'talk' || rows.some(r => r.gold || /leave/i.test(r.text));
      if (!led && await this.away()) { this.walked.push(`${place}: the talk left`); continue; }
      const pick = ZxWalk.unread(rows, place, tried) ?? ZxWalk.pick(rows, place, template, tried);
      this.walked.push(`${place}: ${pick.text}`);
      await this.take(pick.n);
      await this.page.waitForTimeout(900);
    }
    return seen;
  }
  // The page's next page or its ways, not yet read from here, where the stair's way is not on this one.
  static unread<R extends Pick<ZxWalkRow, 'text'>>(rows: R[], place: string, tried: Set<string>): R | undefined {
    if (rows.some(r => ZxWalk.ways[0]!.test(r.text))) { return undefined; }
    const fresh = (re: RegExp) => rows.find(r => re.test(r.text) && !tried.has(`${place}|${r.text}`));
    const next = fresh(/^More…/) ?? fresh(/^Ways/);
    if (next) { tried.add(`${place}|${next.text}`); }
    return next;
  }
  // By the word, never a part of one: at Alistair's store, on a country drawn new, the walk had read itself arrived.
  static stair(place: string): boolean { return /\bstair/i.test(place); }
  // The row the walk to the stair takes here (toTheStair), the place's tried rows kept in tried. What holds the way is
  // fought where the page puts that first: the village's way down goes by the beast in the bone-house (DR-510), and the
  // walk had gone up and down its steps to the end.
  static pick<R extends Pick<ZxWalkRow, 'text' | 'gold'>>(rows: R[], place: string, template: string | null,
    tried: Set<string>): R {
    const fresh = (r: R) => !tried.has(`${place}|${r.text}`);
    const pick = ZxWalk.ways.map(w => rows.find(r => w.test(r.text) && fresh(r))).find(Boolean)
      ?? rows.find(r => r.gold && fresh(r))
      ?? rows.slice(0, 1).find(r => /^Attack\b/.test(r.text))
      ?? rows.find(r => template === 'talk' && /leave/i.test(r.text))
      ?? rows.find(r => ZxWalk.way(r.text) && /market|road into|green|square/i.test(r.text) && fresh(r))
      ?? rows.find(r => ZxWalk.way(r.text) && fresh(r))
      ?? rows.find(r => /^Ways/.test(r.text) && fresh(r))
      ?? rows.find(r => /^Back\b/.test(r.text))
      ?? rows[0]!;
    tried.add(`${place}|${pick.text}`);
    return pick;
  }
  // Below the stair, toward the first fight (ZxHour.fight): a blow at a foe in a fight, else a band standing here
  // attacked, else the way down, else the page's lead, else a leave. Nobody lives at the way in since OR-11175, so that
  // no fight comes on the company there; the first is the robbers', in their camp off the forecourt, and is the
  // company's to begin. The walk had gone past its Attack and paced between the stair and the forecourt to its end.
  static below<R extends Pick<ZxWalkRow, 'text' | 'gold'>>(rows: R[], fight: boolean): R {
    return fight ? rows.find(r => /^Strike|^Attack/i.test(r.text)) ?? rows[0]!
      : rows.find(r => /^Attack\b/.test(r.text))
        ?? rows.find(r => /down|descend|go in|into the|deeper|below/i.test(r.text)) ?? rows.find(r => r.gold)
        ?? rows.find(r => /leave/i.test(r.text)) ?? rows[0]!;
  }
  // Each row hovered in turn, and every row's box read before and after: what moved, by the hovered row's words (the
  // owner, 29 November: a row's words shown on hover grew the page under it, moved the row from under the pointer and
  // flickered for ever). selector: the rows (the Spectrum's by default; the painted page's buttons for its check);
  // measured: what is read before and after (the rows themselves by default; the fight's regions for its check).
  // The page let settle first (still): a page whose words were still coming (the opening's last page, its answer's
  // telling arriving under the busy line) had moved its Go on… under no pointer, read as moved by the hover (OR-7129).
  async steady(selector = '.zx-row', measured = selector): Promise<string[]> {
    const boxes = () => this.page.locator(measured).evaluateAll(els => els.map(e => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
    }));
    await this.still(boxes);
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
  // Until nothing is under way and the boxes read stand where they stood a moment before, three times running (at most
  // five seconds): what the hover then moves, it moves.
  async still(boxes: () => Promise<string[]>) {
    let was = '', same = 0;
    for (let i = 0; i < 25 && same < 3; i++) {
      await this.page.waitForSelector('.zx:not([aria-busy]), .shell', { timeout: 60000 }).catch(() => undefined);
      const now = (await boxes()).join('|');
      same = now === was ? same + 1 : 0;
      was = now;
      await this.page.waitForTimeout(200);
    }
  }
  // Each painting filtered, and drawn.
  async filtered(): Promise<{ src: string; ms: number; filter: number }[]> {
    return (await this.page.evaluate(() => (window as unknown as { kyrieMono: { spectrum(): {
      timings: { src: string; ms: number; filter: number }[] } } }).kyrieMono.spectrum())).timings;
  }
}
