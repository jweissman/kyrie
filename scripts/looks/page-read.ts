/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import type { Line, Wait } from './looks';

interface Read { lines: Line[] }
interface Sampled { at: number; here: string[]; clear: string[] }

// A page read as a player sees it (DR-631, OR-13797), whatever its dress: every line of words shown and every mark that
// can be pressed (Line), from the page itself; and the words timed after a press, looked for at every frame drawn. The
// whole of it runs in the page (install), by its own source.
export class PageRead {
  static readonly name = 'KyriePageRead';
  static readonly ground = 0.6;
  // A row that can be chosen, in either dress.
  static readonly rows = '.zx-row, .choice-row, .hand-menu > button';
  // Once nothing has changed for so long, the page has come to rest.
  static readonly still = 700;
  // And a press that changes no word is let go after so long.
  static readonly patience = 8000;
  static async install(page: Page): Promise<void> {
    if (await page.evaluate(n => n in window, this.name)) { return; }
    await page.addScriptTag({ content: `window.${this.name} = ${PageRead.toString()};` });
  }
  static async lines(page: Page): Promise<Line[]> {
    await this.install(page);
    const read = await page.evaluate(n => (window as unknown as Record<string, typeof PageRead>)[n]!.read(), this.name);
    return read.lines;
  }
  // The page is watched, then pressed (press), then waited on until its words stand still.
  static async after(page: Page, press: () => Promise<unknown>): Promise<Wait> {
    await this.install(page);
    const waited = page.evaluate(n => (window as unknown as Record<string, typeof PageRead>)[n]!.watch(), this.name);
    await page.evaluate(n => {
      (window as unknown as Record<string, typeof PageRead>)[n]!.asked = performance.now();
    }, this.name);
    await press();
    return waited;
  }
  // In the page, from here on.
  static read(): Read {
    const lines: Line[] = [], had = { blocks: new Map<Element, number>(), grounds: new Map<Element, number>() };
    // The words of a block are its own lines', never those of a block within it.
    const words = this.words(), said = new Map<Element, string>();
    for (const n of words) {
      const block = this.block(n.parentElement!);
      said.set(block, `${said.get(block) ?? ''} ${n.textContent!.trim()}`.replace(/\s+/g, ' ').trim());
    }
    for (const n of words) {
      const el = n.parentElement!, block = this.block(el), range = document.createRange(), text = said.get(block)!;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width >= 2 && r.height >= 4) { lines.push(...this.line(el, r, { text, block }, had)); }
      }
    }
    for (const el of document.querySelectorAll('button, a[href], [role="button"], [data-action]')) {
      if ((el.textContent ?? '').trim()) { continue; }
      lines.push(...this.line(el, el.getBoundingClientRect(), { text: '', block: el }, had));
    }
    return { lines };
  }
  static line(el: Element, r: DOMRect, { text, block }: { text: string; block: Element },
    { blocks, grounds }: { blocks: Map<Element, number>; grounds: Map<Element, number> }): Line[] {
    const rect = this.shown(el, r);
    if (!rect || this.faint(el) < 0.3) { return []; }
    const ground = this.grounded(el);
    return [{ rect, at: this.nth(blocks, block), text, size: text ? parseFloat(getComputedStyle(el).fontSize) : 0,
      ...el.closest(this.rows) ? { row: true as const } : {}, ...ground ? { ground: this.nth(grounds, ground) } : {} }];
  }
  static nth(m: Map<Element, number>, e: Element): number { if (!m.has(e)) { m.set(e, m.size); } return m.get(e)!; }
  static words(): Text[] {
    const out: Text[] = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.textContent?.trim() && n.parentElement && !n.parentElement.closest('script, style, noscript')
        && n.parentElement.checkVisibility({ visibilityProperty: true })) { out.push(n as Text); }
    }
    return out;
  }
  // What the words are a line of: the nearest thing about them that is laid out as a block.
  static block(el: Element): Element {
    let e = el;
    while (e.parentElement && /^inline(?!-block|-flex|-grid)|^contents/.test(getComputedStyle(e).display)) {
      e = e.parentElement;
    }
    return e;
  }
  // The part of it in sight: inside the window, and inside whatever about it cuts what runs past it.
  static shown(el: Element, r: DOMRect): [number, number, number, number] | undefined {
    let [x, y, right, foot] = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right),
      Math.min(innerHeight, r.bottom)];
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') { continue; }
      const b = e.getBoundingClientRect();
      [x, y] = [Math.max(x, b.left), Math.max(y, b.top)];
      [right, foot] = [Math.min(right, b.right), Math.min(foot, b.bottom)];
    }
    return right - x >= 2 && foot - y >= Math.min(4, r.height / 2) ? [x, y, right - x, foot - y] : undefined;
  }
  static faint(el: Element): number {
    let o = 1;
    for (let e: Element | null = el; e; e = e.parentElement) { o *= Number(getComputedStyle(e).opacity); }
    return o;
  }
  // The outermost thing about it with a ground or an edge of its own, no larger than three fifths of the window.
  static grounded(el: Element): Element | undefined {
    let found: Element | undefined;
    for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e), b = e.getBoundingClientRect();
      if (b.width * b.height > this.ground * innerWidth * innerHeight) { break; }
      const clear = /^transparent$|, 0(\.0\d*)?\)$|\/ 0(\.0\d*)?\)$/.test(s.backgroundColor);
      const edged = parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0 && s.borderTopStyle !== 'none'
        && !/, 0\)$/.test(s.borderTopColor);
      if (!clear || edged) { found = e; }
    }
    return found;
  }
  // The party's aside is no part of the page a press in it opens: its words, the map's among them, come when they come.
  static readonly beside = '.aside';
  static sample(at: number): Sampled {
    const here: string[] = [], clear: string[] = [];
    for (const n of this.words()) {
      const text = n.textContent!.trim();
      if (n.parentElement!.closest(this.beside)) { continue; }
      here.push(text);
      if (this.faint(n.parentElement!) >= 0.9) { clear.push(text); }
    }
    return { at, here, clear };
  }
  // When the press was asked for, for a key the page's own listeners keep from being heard here (the Spectrum's do).
  static asked = 0;
  static async watch(): Promise<Wait> {
    const seen: Sampled[] = [this.sample(performance.now())], first = seen[0]!.here.join('|'), over = new AbortController();
    let heard = 0;
    for (const kind of ['keydown', 'pointerdown']) {
      addEventListener(kind, e => { if (!heard && e.isTrusted) { heard = performance.now(); } },
        { capture: true, signal: over.signal });
    }
    for (;;) {
      await new Promise(drawn => { requestAnimationFrame(drawn); });
      const last = seen.at(-1)!, s = this.sample(performance.now()), began = heard || this.asked;
      if (s.here.join('|') !== last.here.join('|') || s.clear.join('|') !== last.clear.join('|')) { seen.push(s); }
      const moved = seen.length > 1 && last.here.join('|') !== first;
      const since = s.at - Math.max(began, moved ? seen.at(-1)!.at : 0);
      if (!began || since < (moved ? this.still : this.patience)) { continue; }
      over.abort(); this.asked = 0;
      return this.waited(seen, began);
    }
  }
  static waited(seen: readonly Sampled[], began: number): Wait {
    const had = new Set(seen[0]!.here), last = seen.at(-1)!, news = new Set(last.here.filter(t => !had.has(t)));
    const came = seen.find((s, i) => i > 0 && s.here.some(t => news.has(t))) ?? last;
    const read = seen.find((s, i) => i > 0 && [...news].every(t => s.clear.includes(t))) ?? last;
    return { came: Math.round(came.at - began), read: Math.round(read.at - began) };
  }
}
