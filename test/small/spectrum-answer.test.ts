import { afterEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { Scrolled } from '../../web/reader/stage/scrolled';

// What a press was answered by is in view in the Spectrum, at the cheapest rung (OR-11203, the cold plays of 24
// December: Myriil's answer on a phone and Arannis's at a desk, laid out under the rows and drawn nowhere, the older
// lines standing whole over their place; test/told-newest-browser holds it on the page). The answer is held apart from
// the older lines, the painting gives way to it before it is cut, it is scrolled to by its own first line where it is
// longer than the screen, and a sign says when more is told above or below.
class Answer {
  static readonly css = readFileSync(join(import.meta.dir, '../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  static now(parts: Partial<ZxParts>): string[] {
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: { kind: 'scene', id: 'p', lines: [], rows: [],
      lit: 0, ...parts } }));
    const held = /<div class="zx-now">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
    return [...held.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => m[1]!);
  }
  // A column of a height, scrolled to a place, and something told in it from a line to a line; what it is scrolled to.
  static shown(at: { height: number; from: number; to: number; whole: number; scrolled?: number }): number {
    const box = { scrollTop: at.scrolled ?? 0, clientHeight: at.height, scrollHeight: at.whole, parentElement: null,
      getBoundingClientRect: () => ({ top: 0, bottom: at.height, height: at.height }) };
    Object.assign(globalThis, { getComputedStyle: () => ({ overflowY: 'auto' }) });
    Scrolled.reveal({ parentElement: box, getBoundingClientRect: () => ({ top: at.from - box.scrollTop,
      bottom: at.to - box.scrollTop, height: at.to - at.from }) } as unknown as HTMLElement);
    return box.scrollTop;
  }
}
const was = globalThis.getComputedStyle;

describe('the answer to a press, in the Spectrum', () => {
  afterEach(() => { Object.assign(globalThis, { getComputedStyle: was }); });
  it('is held apart from the older lines, and is all that is told where nothing older is', () => {
    const place = { text: 'The cobbles are slick.', kind: 'place' };
    expect(Answer.now({ lines: [place, { text: 'You lift the latch.', now: true }] })).toEqual(['You lift the latch.']);
    expect(Answer.now({ lines: [place, { text: 'Six men snore.' }] })).toEqual(['The cobbles are slick.', 'Six men snore.']);
    // A page of the title's or the books' answers nothing: it is read from its head.
    expect(Answer.now({ kind: 'page', lines: [place] })).toEqual([]);
  });
  // A night's sleep, who went, a letter and a level, and under them what the four rows ask: "Take Spoken To First" and
  // "Take Blade focus" had stood under the first of it, the question below the box's foot (v3-11, P119; OR-13393).
  it('is what the page asks, where it asks something, and never the telling before it', () => {
    const asks = 'You have a perk to choose, one of these.';
    const lines = [{ text: 'You sleep for six hours.', now: true as const }, ...ZxPlay.part({ kind: 'asked', text: asks })];
    expect(Answer.now({ lines })).toEqual([asks]);
    expect(Answer.now({ lines, asked: 'You could be killed.' })).toEqual([asks, 'You could be killed.']);
  });
  it('begins, in a talk, at what the company last said, and never loses its first lines to the older ones\' cut', () => {
    const said = (n: number) => Array.from({ length: n }, (_, i) => ({ text: `line ${i + 1}`, kind: 'speech' as const }));
    const lines = [...said(4), { text: 'You ask for news.', kind: 'you' as const }, ...said(8)];
    const told = ZxPlay.said(lines, ZxPlay.heard);
    expect(told.map(l => l.text)).toEqual(['> You ask for news.', ...said(8).map(l => l.text)]);
    expect(told.every(l => l.now)).toBe(true);
    const short = ZxPlay.said([...said(4), { text: 'You ask for news.', kind: 'you' as const }, ...said(2)], ZxPlay.heard);
    expect([short.length, short.filter(l => l.now).length]).toEqual([ZxPlay.heard, 3]);
  });
  it('has the painting give way to it on a phone, as far as the screen goes and no further', () => {
    const phone = ZxGrids.of(390, 844, 1), rest = ZxGrids.place(phone, true, 30);
    expect(ZxGrids.place(phone, true, 30, rest.most + 3)).toMatchObject({ most: rest.most + 3, top: rest.top - 3 });
    expect(ZxGrids.place(phone, true, 30, 2)).toEqual(rest);
    expect(ZxGrids.place(phone, true, 30, 99).most).toBe(phone.rows - 2);
  });
  it('is scrolled to whole where the box holds it, and by its own first line where it is longer', () => {
    const sign = Scrolled.sign;
    expect(Answer.shown({ height: 300, from: 260, to: 420, whole: 420 })).toBeGreaterThanOrEqual(120);
    expect(Answer.shown({ height: 300, from: 260, to: 420, whole: 420 })).toBeLessThanOrEqual(260 - sign);
    expect(Answer.shown({ height: 300, from: 260, to: 700, whole: 700 })).toBe(260 - sign);
    // Already whole in view, nothing moves.
    expect(Answer.shown({ height: 300, from: 100, to: 200, whole: 500 })).toBe(0);
  });
  it('says when more is told above what is shown, and below it', () => {
    expect(Answer.css).toMatch(/\.zx-text\b[^{}]*\[data-above\]::before \{ content: '▲'/);
    expect(Answer.css).toMatch(/\.zx-text\b[^{}]*\[data-more\]::after \{ content: '▼'/);
  });
});
