/// <reference lib="dom" />
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';

// Fights watched press by press on the page itself, as four kinds of player meet them (OR-14114, DR-684): the saves
// fights-met.ts keeps, each opened in the built site in the dress it opens in, and its attack pressed.
//   quick    takes the row that is lit, every time;
//   careful  turns a blow aside where a row says it would, uses each thing it has once, and then the lit row;
//   orders   gives the company the order to strike, whenever it can;
//   leaves   lets the fight be fought on wherever that is offered, and takes the lit row where it is not.
// Of each press: what was pressed of what was offered; how long the page took to come to rest and for how much of
// that nothing on it changed; how many blows it told and in how many changes of the page; and how many new words.
//   bun scripts/fights-watched.ts <folder of pictures> <save.json> …     (after bun run web:build)
type Kind = 'quick' | 'careful' | 'orders' | 'leaves';
export interface Pressed { row: string; offered: string[]; shown: number; still: number; blows: number;
  changes: number; words: number; drawn: Drawn }
// Of the blows a press told: how many lines of words, numbers risen over whoever was struck, and bars moved; and in
// how many changes of the page the lines came.
export interface Drawn { lines: number; hits: number; bars: number; together: number }
export interface Watched { fight: string; player: Kind; presses: Pressed[]; rounds: number; ended: string; lost: number;
  of: number }
interface Seen { text: string; rows: string[]; round: number; outcome: string | null; exchanges: number;
  combat: boolean; hp: number }
interface Ticks { at: number[]; lines: number[]; hits: number; bars: number; said: Record<string, number> }

export class FightsWatched {
  static readonly kinds: readonly Kind[] = ['quick', 'careful', 'orders', 'leaves'];
  // The page is at rest once nothing on it has changed for so long; and a pause less than this is not seen as one.
  static readonly rest = 900;
  static readonly pause = 250;
  static readonly most = 60;
  private readonly used = new Set<string>();
  private constructor(private readonly page: Page, private readonly kind: Kind, private readonly to: string) {}
  static async watch(browser: Browser, save: string, kind: Kind, to: string): Promise<Watched> {
    const { page } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { query: '?render=spectrum' });
    page.setDefaultTimeout(30000);
    try {
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(readFileSync(save, 'utf8'))})`);
      await page.waitForSelector('.zx [data-row]', { timeout: 120000 });
      await page.waitForTimeout(1500);
      await page.evaluate(this.observe);
      return await new FightsWatched(page, kind, to).fought(basename(save, '.json'));
    } finally { await page.close(); }
  }
  // In the page: when it changes, the lines of words that are new to it (each as often as it is said), and the marks
  // drawn of a blow: the number risen, and a bar moved.
  private static observe(this: void): void {
    const ticks: Ticks = { at: [], lines: [], hits: 0, bars: 0, said: {} };
    (window as unknown as { ticks: Ticks }).ticks = ticks;
    const root = document.querySelector('.zx')!.parentElement!;
    new MutationObserver(all => {
      // Embers go on rising in a place at rest, and a row's mark goes on turning: neither is a change of its telling.
      const seen = all.filter(m => !(m.target instanceof Element && m.target.matches('.zx-embers, .row-mark')));
      if (!seen.length) { return; }
      const now = performance.now(), said: Record<string, number> = {};
      const added = seen.flatMap(m => [...m.addedNodes]).filter(n => n instanceof Element);
      const [hits, bars] = ['.zx-hit', '.zx-foe-bar']
        .map(kind => added.filter(n => n.matches(kind) || n.querySelector(kind)).length);
      for (const line of document.querySelectorAll('.zx-line')) {
        const t = line.textContent ?? '';
        said[t] = (said[t] ?? 0) + 1;
      }
      for (const [t, n] of Object.entries(said)) {
        for (let more = n - (ticks.said[t] ?? 0); more > 0; more--) { ticks.lines.push(now); }
        ticks.said[t] = Math.max(n, ticks.said[t] ?? 0);
      }
      ticks.at.push(now); ticks.hits += hits!;
      ticks.bars += bars! + seen.filter(m => m.target instanceof Element && m.target.matches('.zx-left')).length;
    }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
    // A change of its own, so that the lines that are there already are known before the first press.
    root.setAttribute('data-watched', '');
  }
  private async fought(fight: string): Promise<Watched> {
    const presses: Pressed[] = [], before = await this.seen();
    let now = before, last = before, begun = false;
    for (let n = 0; n < FightsWatched.most; n++) {
      // Begun by its attack, in the folder that faces them where the page keeps it there.
      const on: number = begun ? -1 : this.first(now.rows, /^Attack/, /^Face .+…/);
      const row = begun ? this.row(now.rows) : on;
      begun ||= !/^Face .+…/.test(now.rows[on] ?? '');
      const pressed = await this.press(now, row);
      presses.push(pressed.press); now = pressed.now;
      if (now.combat) { last = now; }
      await this.picture(fight, n);
      if (begun && (!now.combat || now.outcome)) { break; }
    }
    return { fight, player: this.kind, presses, rounds: last.round,
      ended: last.outcome ?? (now.combat ? 'undecided' : 'left'), lost: before.hp - now.hp, of: before.hp };
  }
  private async picture(fight: string, n: number): Promise<void> {
    const at = join(this.to, fight, this.kind);
    mkdirSync(at, { recursive: true });
    await this.page.screenshot({ path: join(at, `${String(n).padStart(2, '0')}.png`) });
  }
  private first(rows: readonly string[], ...words: RegExp[]): number {
    return words.map(w => rows.findIndex(r => w.test(r.split('\n')[0]!))).find(i => i >= 0) ?? 0;
  }
  private row(rows: readonly string[]): number {
    const at = this.chosen(rows);
    return at < 0 || this.open(rows[at]) ? at : Math.max(0, rows.findIndex(r => this.open(r)));
  }
  private chosen(rows: readonly string[]): number {
    switch (this.kind) {
      case 'quick': return 0;
      case 'careful': return this.thing(rows);
      case 'orders': return this.first(rows, /strike$|^Company, strike|^Strike, all/i, /^Company orders/);
      case 'leaves': return this.first(rows, /^(Fight|Press) on/);
    }
  }
  // A row that may not be taken now is shown with its reason, and nobody presses it.
  private static readonly barred = 'not now: ';
  private open(row?: string): boolean { return !!row && !row.startsWith(FightsWatched.barred); }
  // The careful player's: a blow turned aside; else a thing not used yet, found on the page or in the folders behind
  // "More…"; else the lit row. aimed: whom the thing just taken is for is asked, and the first is taken.
  private static readonly folders = /^(More|Abilities|Spells|Items|Other)( [a-z]+)?…/;
  private static readonly plain = new RegExp('^(Strike|Shoot|Attack|Engage|Flee|Fight|Press|Company|Defend|Let|Go on|'
    + 'Back|Wait|Something else)');
  private aimed = false;
  private path: string[] = [];
  private thing(rows: readonly string[]): number {
    const names = rows.map(r => r.split('\n')[0]!), folders = FightsWatched.folders;
    if (this.aimed) { this.aimed = false; return 0; }
    const fresh = names.map((r, i) => i).filter(i => this.open(names[i]) && !this.used.has(names[i]!)
      && !FightsWatched.plain.test(names[i]!));
    if (names.some(r => /^(Fight|Press) on/.test(r))) { this.path = []; }
    const aside = rows.findIndex(r => /turns .+ aside/.test(r));
    const next = [aside, ...fresh.filter(i => !folders.test(names[i]!)), ...fresh].find(i => i >= 0);
    // Folders with nothing new in them are left, by the key that leaves them, and not opened again; a blow is turned
    // aside as often as one comes.
    if (this.path.length && next === undefined) {
      for (const folder of this.path) { this.used.add(folder); }
      return -1;
    }
    const at = next ?? 0, name = names[at]!, folder = folders.test(name);
    if (!folder && at !== aside && !FightsWatched.plain.test(name)) { this.used.add(name); }
    this.path = folder ? [...this.path, name] : [];
    this.aimed = !folder && name.endsWith('…');
    return at;
  }
  private async press(was: Seen, row: number): Promise<{ press: Pressed; now: Seen }> {
    const from = await this.page.evaluate(() => {
      const { ticks } = window as unknown as { ticks: Ticks };
      Object.assign(ticks, { hits: 0, bars: 0 }); ticks.at.length = 0; ticks.lines.length = 0;
      return performance.now();
    });
    if (row < 0) { await this.page.keyboard.press('Escape'); }
    else { await this.page.locator('.zx [data-row]').nth(row).click(); }
    await this.page.waitForFunction(rest => {
      const s = (window as unknown as { kyrieMono: { inspect(): { pending: boolean } } }).kyrieMono.inspect();
      const { at } = (window as unknown as { ticks: Ticks }).ticks, last = at.at(-1);
      return !s.pending && !!last && performance.now() - last > rest
        && [...document.querySelectorAll('.zx [data-row]')].some(r => !r.textContent?.includes('Pause combat'));
    }, FightsWatched.rest, { timeout: 30000, polling: 50 });
    const ticks = await this.page.evaluate(() => (window as unknown as { ticks: Ticks }).ticks);
    const at = ticks.at.map(t => t - from);
    const now = await this.seen(), gaps = at.map((t, i) => t - (at[i - 1] ?? 0)).filter(g => g > FightsWatched.pause);
    // Changes a frame apart are one change to the eye.
    const changes = at.filter((t, i) => !i || t - at[i - 1]! > 60).length, old = new Set(was.text.split('\n'));
    const words = now.text.split('\n').filter(l => !old.has(l)).join(' ').split(/\s+/).filter(Boolean).length;
    const offered = was.rows.map(r => r.replace(/\n/g, ' / '));
    return { now, press: { row: offered[row] ?? 'Escape', offered,
      shown: Math.round(at.at(-1) ?? 0), still: Math.round(gaps.reduce((a, b) => a + b, 0)),
      blows: Math.max(0, now.exchanges - was.exchanges), changes, words,
      drawn: { lines: ticks.lines.length, hits: ticks.hits, bars: ticks.bars,
        together: ticks.lines.filter((t, i) => !i || t - ticks.lines[i - 1]! > 60).length } } };
  }
  private async seen(): Promise<Seen> {
    const rows = await this.page.locator('.zx [data-row]').evaluateAll((all, barred) => all.map(r =>
      (r.getAttribute('aria-disabled') === 'true' ? barred : '') + (r as HTMLElement).innerText), FightsWatched.barred);
    return { rows, ...await this.page.evaluate(() => {
      type Combat = { round: number; outcome: string | null; exchanges: unknown[] };
      type Shown = { combat?: Combat; party?: { hp: number | { now: number } }[] };
      const s = (window as unknown as { kyrieMono: { inspect(): Shown } }).kyrieMono.inspect(), c = s.combat;
      const hp = (s.party ?? []).reduce((n, m) => n + (typeof m.hp === 'number' ? m.hp : m.hp.now), 0);
      return { text: document.querySelector<HTMLElement>('.zx')!.innerText, round: c?.round ?? 0,
        outcome: c?.outcome ?? null,
        exchanges: c?.exchanges.length ?? 0, combat: !!c, hp };
    }) };
  }
  static async main([to, ...saves]: string[]): Promise<void> {
    const browser = await MonoBrowser.launch(MonoBrowser.pictures), all: Watched[] = [];
    try {
      for (const save of saves) {
        for (const kind of this.kinds) {
          const w = await this.watch(browser, save, kind, to!)
            .catch((e: Error) => { console.log(`${save} ${kind}: ${e.message.split('\n')[0]}`); });
          if (!w) { continue; }
          all.push(w);
          console.log(this.line(w));
        }
      }
    } finally { await browser.close(); }
    writeFileSync(join(to!, 'watched.json'), JSON.stringify(all, null, 1));
  }
  static line(w: Watched): string {
    const shown = this.sum(w, p => p.shown) / 1000, still = this.sum(w, p => p.still) / 1000;
    return `${w.fight} ${w.player}: ${w.presses.length} presses, ${w.rounds} rounds, ${w.ended}, lost ${w.lost} of `
      + `${w.of}; shown ${shown.toFixed(1)} s, still for ${still.toFixed(1)}; ${this.sum(w, p => p.blows)} blows in `
      + `${this.sum(w, p => p.drawn.lines)} lines, told in ${this.sum(w, p => p.drawn.together)} changes, `
      + `${this.sum(w, p => p.drawn.hits)} numbers, ${this.sum(w, p => p.drawn.bars)} bars; `
      + `${this.sum(w, p => p.words)} words`;
  }
  private static sum(w: Watched, of: (p: Pressed) => number): number {
    return w.presses.reduce((n, p) => n + of(p), 0);
  }
}
if (import.meta.main) { await FightsWatched.main(process.argv.slice(2)); }
