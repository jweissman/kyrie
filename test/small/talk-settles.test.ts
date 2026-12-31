import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkScroll } from '../../web/reader/stage/talk-scroll';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import type { ReaderApp } from '../../web/reader/reader-app';

// Where a talk stands in its page (OR-11372; the owner, 25 December: "Conversation shouldn't start scrolled if we can
// avoid it"). A page of 800 high, scrolled as one: the answer's first words so far down it, and its last row; read by
// the boxes the page would give (the pages themselves: test/reply-in-view-browser).
class Page {
  scrollTop = 0;
  static readonly high = 800;
  constructor(readonly reply: number, readonly last: number) {}
  readonly clientTop = 0;
  readonly clientHeight = Page.high;
  getBoundingClientRect() { return { top: 0, bottom: Page.high }; }
  at(top: number, high = 20) {
    return { parentElement: this,
      getBoundingClientRect: () => ({ top: top - this.scrollTop, bottom: top + high - this.scrollTop }) };
  }
  querySelectorAll(of: string) { return of.includes('.leave') ? [this.at(this.last - 60), this.at(this.last - 20)] : []; }
  querySelector() { return null; }
  settled(opens: boolean, waiting = false): number {
    const as = (e: unknown) => e as HTMLElement;
    TalkScroll.settle(as(this.at(this.reply + 100)), waiting ? undefined : as(this.at(this.reply)), opens);
    return this.scrollTop;
  }
}
const was = globalThis.getComputedStyle;
beforeEach(() => {
  globalThis.getComputedStyle = (() => ({ overflowY: 'auto', position: 'static', scrollPaddingTop: '40px',
    scrollPaddingBottom: '20px' })) as unknown as typeof getComputedStyle;
});
afterEach(() => { globalThis.getComputedStyle = was; });
describe('a talk', () => {
  it('opens at its first words, however far down its rows go', () => {
    expect([new Page(80, 400).settled(true), new Page(80, 1300).settled(true)]).toEqual([0, 0]);
  });
  it('is not moved by an answer that stands in view with its rows', () => {
    expect(new Page(500, 780).settled(false)).toBe(0);
  });
  it('is brought down as far as its last row needs, and never past the answer\'s first words', () => {
    expect(new Page(500, 900).settled(false)).toBe(120);
    expect(new Page(300, 1500).settled(false)).toBe(260);
  });
  it('has what you said in view while the answer is waited for', () => {
    expect([new Page(200, 500).settled(false, true), new Page(900, 1200).settled(false, true)]).toEqual([0, 240]);
  });
  it('is brought into view again where the window\'s width changes, and never for its height alone', () => {
    const had = globalThis.window, heard = new Map<string, () => void>(), window = { innerWidth: 820,
      addEventListener: (kind: string, on: () => void) => { heard.set(kind, on); },
      removeEventListener: (kind: string) => { heard.delete(kind); } };
    globalThis.window = window as unknown as typeof globalThis.window;
    try {
      let settled = 0;
      const done = TalkScroll.turned(() => { settled++; });
      heard.get('resize')!();
      expect(settled).toBe(0);
      window.innerWidth = 390;
      heard.get('resize')!();
      heard.get('resize')!();
      expect(settled).toBe(1);
      done();
      expect(heard.size).toBe(0);
    } finally { globalThis.window = had; }
  });
});
// OR-11373: "maybe literally on the gutter line/margin we could have a tiny station ID/quick persona card". Since
// DR-548 it heads the black what is said stands on, apart from what scrolls.
describe('whoever is spoken with', () => {
  it('is named on a line of their own, by their name and what they are', () => {
    const app = { menu: { talk: { subject: { portrait: { large: 'x.webp' } } } } } as unknown as ReaderApp;
    const card = renderToStaticMarkup(createElement(TalkStage.Speaker, { app, name: 'Baldrus',
      role: 'Keeper of the store at Mossrest' }));
    expect(card).toBe('<header class="speaker"><div class="said-of"><h1 class="n">Baldrus</h1>'
      + '<p class="r">Keeper of the store at Mossrest</p></div></header>');
  });
});
// DR-548 (the owner, 29 December: "going back to the black rhs design … flush with the bottom and right"), and of
// DR-527 what stands (28 December: "I don't think we should emphasize that borderline"): the stylesheet's own word for
// it, the pages themselves photographed and measured in test/talk-composed-browser.
describe('a talk drawn beside the place', () => {
  const css = readFileSync(join(import.meta.dir, '../../web/reader/talk.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = (of: RegExp) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(r => of.test(r[1]!)).map(r => r[2]!);
  it('has the place going down into the black the words stand on, with no line between them', () => {
    const place = rules(/^\s*\.sitter \.scene-surface\s*$/)[0];
    expect(place).toMatch(/--let-go: linear-gradient\(to left, transparent.*mask-image: var\(--let-go\)/);
    expect(rules(/^\s*\.talk\s*$/)[0]).toMatch(/background: var\(--ground\)/);
  });
  it('lets go a side the painter cut, wherever it is in the open', () => {
    expect(rules(/^\s*\.sitter\.in-place > img\[data-cut~="left"\]\s*$/)[0]).toMatch(/--fade-left: 10%/);
    expect(rules(/\[data-side="left"\]\[data-cut~="right"\]\s*$/)[0]).toMatch(/--fade-right: 10%/);
  });
  it('draws no card or rule on the line between the likeness and what is said', () => {
    const named = rules(/(^|[\s,])\.speaker\s*$|\.speaker\s*,/);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(r => /(^|;)\s*(border|outline)[\w-]*\s*:/.test(r))).toEqual([]);
  });
});
