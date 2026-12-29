/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoDriver } from './mono-driver';

// The painted page's first minutes, walked as a player meets them (the owner, 29 November, night: "Let's get the
// existing experiences as clean as possible"; test/mono-hour-browser): the title, New Game, a life set out with what
// the making offers, the opening answered, then the first scene and on, taking the aim's gold where it stands, else the
// row of the four taken least, a talk's first new question and its leave, a fight fought on by the company's own (T), a
// book or the map put away. On each page, as a census:
// - the four: the rows of the page's menu drawn, a page's turn (Something else…, More…) and a store's wares apart (the
//   one long list, AGENTS.md), never more than four (the owner: "I'm sometimes seeing more than 4 options");
// - what moves when each row is hovered (the Spectrum's lesson, OR-2557: nothing);
// - a drawn number on a row (OR-2555: none);
// - on a place at rest, its words' grounds (OR-2556: solid, the painting whole behind them, no shade laid over it);
// - the place-mark and its dash, drawn only where the page stands at a physical place (the owner, 29 November).
// - every row of the menu inside the window as the page stands, scrolled where it scrolls to (the owner, 29 November,
//   at a laptop's window: "it shouldn't make content hidden due to overflowing the area"; an answer and three notes
//   had put the four under the window's foot).
export interface MonoPage { at: string; mode: string; four: string[]; moved: string[]; numbered: string[];
  ground: string[]; marks: number; outside: string[]; card?: number }
export class MonoHour {
  readonly pages: MonoPage[] = [];
  private readonly taken = new Map<string, number>();
  private readonly talked = new Set<string>();
  readonly d: MonoDriver;
  // seen: told each page once it is counted (a contact sheet's camera: scripts/mono-hour-sheets).
  constructor(readonly page: Page, private readonly seen?: (at: string) => Promise<void>) {
    this.d = new MonoDriver(page);
  }
  static readonly rows = '#page .choice-row, .shell .choice-row';
  // The pages where the company stands somewhere: a place, a talk there, a fight, a book over it.
  static readonly placed = new Set(['explore', 'talk', 'combat', 'journal', 'party', 'pack', 'story', 'map']);
  async mode(): Promise<string> { return (await this.d.inspect()).mode; }
  async census(at: string): Promise<MonoPage> {
    await this.page.mouse.move(0, 0);
    await this.page.waitForTimeout(300);
    const mode = await this.mode();
    const seen = await this.page.evaluate(() => {
      const visible = (e: Element) => (e as HTMLElement).offsetParent !== null
        && !e.closest('.portraits, details:not([open]), .opened-list, .lens-rest');
      // A page's turn: the place's Something else… and its pages, a talk's next page, creation's More….
      const turn = (e: Element) => /^(place:more|focus:page:)/.test(e.getAttribute('data-act') ?? '')
        || /^(more-talk|more-cards)$/.test(e.getAttribute('data-action') ?? '') || e.getAttribute('data-option') === 'more'
        || e.closest('[data-question="more"], .more-talk') !== null;
      const store = !!document.querySelector('[data-action="talk:back"]');
      const menus = [...document.querySelectorAll('[data-slot="menu"]')];
      const four = store ? [] : menus.flatMap(m => [...m.querySelectorAll('.choice-row')])
        .filter((e, i, all) => visible(e) && !turn(e) && all.indexOf(e) === i)
        .map(e => (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 60));
      const numbered = [...document.querySelectorAll('.choice-row > .row-key')].filter(visible)
        .map(e => (e as HTMLElement).innerText.trim()).filter(t => /^\d+$/.test(t));
      // The place at rest: every box of words over the painting solid, and nothing laid over the painting itself.
      const ground: string[] = [];
      const scene = document.querySelector('.shell.scene-full .world-page.scale-scene');
      if (scene) {
        // The telling's own column, not the panel: since the rows were freed (OR-8196, the owner, 11 December) the
        // panel is no box, its rows each on a faint ground of their own, and the words told stand on the solid ground;
        // a column with nothing told has none (OR-8420).
        for (const sel of ['.world-body > .focus .told-col', '.world-bar .title-block']) {
          const e = scene.querySelector(sel);
          if (!e || !(e as HTMLElement).innerText.trim()) { continue; }
          const s = getComputedStyle(e), alpha = /rgba\([^)]*,\s*([\d.]+)\)/.exec(s.backgroundColor)?.[1];
          if (alpha !== undefined || s.backgroundColor === 'transparent') { ground.push(`${sel}: ${s.backgroundColor}`); }
          if (s.backdropFilter !== 'none') { ground.push(`${sel}: ${s.backdropFilter}`); }
        }
        const body = scene.querySelector('.world-body > .surface');
        const over = body && getComputedStyle(body, '::after').content;
        if (over && over !== 'none') { ground.push(`the painting shaded: ${over}`); }
        const bar = scene.querySelector('.world-bar');
        if (bar && getComputedStyle(bar).backgroundColor !== 'rgba(0, 0, 0, 0)') { ground.push('a band over the painting'); }
      }
      const marks = [...document.querySelectorAll('.place-mark, .place-dash')].filter(visible).length;
      // A talk opens at its first words (DR-422), upright one page that scrolls, at a desk the conversation's own
      // column: a row it comes down to is under the foot by that rule. In a low window that is only a greeting longer
      // than most (OR-11786).
      const scrolled = (e: Element, under: number) => {
        const talk = e.closest('.talk'), box = [talk, e.closest('.talk .dialogue')]
          .find(b => !!b && getComputedStyle(b).overflowY === 'auto');
        return !!box && box.scrollHeight - box.clientHeight - box.scrollTop >= under - 1;
      };
      const outside = store ? [] : menus.flatMap(m => [...m.querySelectorAll('.choice-row')]).filter(visible)
        .filter(e => { const r = e.getBoundingClientRect();
          return r.top < -1 || (r.bottom > innerHeight + 1 && !scrolled(e, r.bottom - innerHeight)); })
        .map(e => `${(e as HTMLElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 40)} at ${Math.round(e.getBoundingClientRect().top)}`);
      // Where the place's card stands, on a screen that has it over the panel (HeadYield).
      const card = document.querySelector('.world-page.scale-scene[data-over] .title-block')?.getBoundingClientRect().top;
      return { four, numbered, ground, marks, outside, ...card === undefined ? {} : { card: Math.round(card) } };
    });
    const moved = await this.steady();
    await this.seen?.(at);
    const shown = { at, mode, moved, ...seen };
    this.pages.push(shown);
    return shown;
  }
  // Each row hovered in turn, every row's box the same after (as ZxWalk.steady), the row first scrolled into view where
  // its column scrolls, as a hand coming to it would have it, so that a scroll is not taken for a move.
  async steady(): Promise<string[]> {
    const rows = this.page.locator(MonoHour.rows), moved: string[] = [];
    const boxes = () => rows.evaluateAll(els => els.map(e => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
    }));
    for (let i = 0, n = await rows.count(); i < n; i++) {
      const row = rows.nth(i);
      if (!await row.isVisible()) { continue; }
      await row.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(MonoHour.none);
      await this.page.mouse.move(0, 0);
      await this.page.waitForTimeout(60);
      const before = await boxes();
      await row.hover({ timeout: 2000 }).catch(MonoHour.none);
      await this.page.waitForTimeout(120);
      if ((await boxes()).join('|') !== before.join('|')) { moved.push((await row.textContent())?.trim() ?? `row ${i}`); }
    }
    await this.page.mouse.move(0, 0);
    return moved;
  }
  private static none(): void { /* not there to scroll to, or to hover */ }
  // From the title to the first scene: New Game, set out with what the making offers, the opening answered.
  async begin() {
    await this.page.waitForSelector('[data-action="options"]', { timeout: 120000 });
    await this.census('the title');
    await this.page.click('[data-action="begin"]');
    await this.page.waitForSelector('[data-action="set-out-now"]');
    await this.page.waitForTimeout(800);
    await this.census('new game');
    await this.page.click('[data-action="set-out-now"]');
    await this.page.waitForSelector('[data-mode="prologue"], [data-mode="explore"]', { timeout: 120000 });
    for (let i = 0; i < 14 && await this.mode() !== 'explore'; i++) {
      await this.page.waitForTimeout(2600);
      // An answer on the road may come to a fight (the pedlar's robbers): fought on, as play's fights are.
      if (await this.mode() === 'combat') { await this.d.fight(); continue; }
      if (await this.mode() === 'prologue') { await this.census(`the opening ${i + 1}`); }
      await this.page.keyboard.press(await this.page.locator('[data-action="answer"]').count() ? '1' : 'Enter');
    }
    await this.page.waitForSelector('[data-mode="explore"]', { timeout: 30000 });
    await this.page.waitForTimeout(1500);
  }
  // So many turns on: each page counted, then gone on from as a player would.
  async play(turns: number) {
    for (let i = 0; i < turns; i++) {
      const mode = await this.mode();
      await this.census(`turn ${i + 1} (${mode})`);
      await this.on(mode);
    }
  }
  private async on(mode: string) {
    if (mode === 'combat') { await this.d.fight(); return; }
    if (mode === 'talk') { await this.talk(); return; }
    if (mode !== 'explore') { await this.d.key('Escape'); return; }
    const gold = this.page.locator('ol.led > li[data-continues] .choice-row').first();
    const id = await gold.count() ? await gold.getAttribute('data-choice') ?? await gold.getAttribute('data-act') : null;
    if (id && (this.taken.get(id) ?? 0) < 2) { await this.take(gold, id); return; }
    const rows = this.page.locator('ol.led > li[data-promoted] .choice-row');
    const ids = await rows.evaluateAll(els => els.map(e => e.getAttribute('data-choice') ?? e.getAttribute('data-act') ?? ''));
    if (!ids.length) { await this.d.key('Escape'); return; }
    const least = ids.reduce((a, b, i) => ((this.taken.get(b) ?? 0) < (this.taken.get(ids[a]!) ?? 0) ? i : a), 0);
    await this.take(rows.nth(least), ids[least]!);
  }
  private async take(row: ReturnType<Page['locator']>, id: string) {
    this.taken.set(id, (this.taken.get(id) ?? 0) + 1);
    await row.click();
    await this.d.settle();
    await this.page.waitForTimeout(600);
  }
  // A talk: its first question not yet asked, once; then its leave.
  private async talk() {
    const who = await this.page.locator('.talk .speaker h1').first().textContent().catch(() => undefined) ?? 'someone';
    const ask = this.page.locator('.talk .replies:not(.leave) li:not(.asked) > .choice-row').first();
    if (!this.talked.has(who) && await ask.count()) {
      this.talked.add(who);
      await ask.click(); await this.d.settle(); await this.page.waitForTimeout(600);
      return;
    }
    if (await this.page.locator('[data-action="talk:back"]').count()) { await this.page.click('[data-action="talk:back"]'); }
    await this.d.key('Escape');
    await this.page.waitForTimeout(400);
  }
}
