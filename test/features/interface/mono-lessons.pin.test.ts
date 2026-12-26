import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
// The language loaded whole before the page's modules (OR-542: Kyr's entry loaded first is half-made).
import '../../support/tiny';
import { ChoiceRow } from '../../../web/reader/stage/choice-row';
import { Notices } from '../../../web/reader/notices';
import { SecondLook } from '../../../web/reader/stage/second-look';
import { RowDepth } from '../../../src/frame/row-depth';
import { Depth } from '../../../src/topology/depth';
import { Words } from '../../../src/presentation/words';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's lessons on the painted
// page (doc/design/spectrum-lessons-2026-11-29.md (archived: docs-prune-2026-12-28); the owner, 29 November, night:
// "Let's get the existing experiences
// as clean as possible"), each held here by its own check and walked on the page by test/mono-hour-browser:
// - one indicator to a row and no number (OR-2555), the keys unseen shortcuts that Help says;
// - the place at rest on its whole painting, its words on solid ground (OR-2556);
// - a considered row's second look in one reserved line of fixed height under the rows, never under the row
//   (OR-2557);
// - depth said in levels (the owner: "4 levels down").
const css = (file: string) => readFileSync(`web/reader/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// The declarations of every rule whose selector ends with this one, in the sheet's order.
const rule = (file: string, selector: string): string => [...css(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(m => m[1]!.split(',').some(s => s.trim().endsWith(selector))).map(m => m[2]!).join(';');
const app = { state: { frame: {} } } as unknown as ReaderApp;

describe('Interface › The Spectrum\'s lessons on the painted page', () => {
  it('draws one indicator to a row and no number, its keys unseen shortcuts said in Help', () => {
    const row = renderToStaticMarkup(createElement(ChoiceRow.Parts, { label: 'Look for your father', number: 1,
      indicator: { tone: 'gold', words: 'your aim', witnesses: [] } as never }));
    expect(row.match(/class="prism-bar row-mark/g)).toHaveLength(1);
    expect(row).not.toMatch(/row-key|<kbd/);
    expect(row).not.toContain('>1<');
    expect(renderToStaticMarkup(createElement(Notices.Help, {}))).toContain('1–9');
  });
  it('lays the place at rest on its whole painting, its words on solid ground', () => {
    // The ground is the dark table's, opaque.
    expect(/--ground:\s*#[0-9A-Fa-f]{6}\b/.test(css('foundations.css'))).toBe(true);
    for (const at of ['.world-body > .focus.focus', '> .world-bar .title-block', '.portrait .pn', '.talk .dialogue']) {
      expect(rule('rest.css', at)).toMatch(/background:\s*var\(--ground\)/);
    }
    expect(rule('rest.css', '.world-body > .focus.focus')).toMatch(/backdrop-filter:\s*none/);
    // No band laid over the painting's top, and no shade over its foot or its side: the last word on each is none.
    expect(rule('rest.css', '.scale-scene > .world-bar').split(';').filter(d => /background:/.test(d)).at(-1))
      .toMatch(/background:\s*none/);
    expect(rule('rest.css', '.world-body > .surface::after')).toMatch(/content:\s*none/);
    expect(rule('rest.css', '.scene-surface:not(.unlit) .scene-view .scenery::after')).toMatch(/content:\s*none/);
  });
  it('says a row\'s second look, once asked for, in one reserved line of fixed height, never under the row', () => {
    const depth = RowDepth.of('Ask Eamon for news of the beeches beyond the mill-race');
    const seen = SecondLook.parts(undefined, {}, 'row', { depth, drawn: depth.intent });
    expect(Object.keys(seen).sort()).toEqual(['look', 'more']);
    // The line stands whether or not a look is open, and its height is its own; what is open stands on the rows' glass.
    expect(renderToStaticMarkup(createElement(SecondLook.Line, { app }))).toBe(
      '<li class="look-line" data-look-line="" aria-live="polite"></li>');
    const line = rule('menu.css', ':root .look-line');
    // Two lines, or what the page's rows cost and risk at its tallest, whichever is asked (OR-11206).
    expect(line).toMatch(/(?:^|;)\s*min-height:\s*calc\(2\.8em \+ 16px\)/);
    expect(rule('menu.css', ':root .look-line > .second-look')).toMatch(/position:\s*absolute/);
    expect(line).toMatch(/overflow:\s*hidden/);
    expect(rule('menu.css', ':root .look-line > .second-look')).toMatch(/background:\s*rgba\(12, 13, 17, \.84\)/);
    // A finger's look, opened with its words, is said in the line.
    const screen = {};
    SecondLook.looks.toggle('row', screen, [depth.title]);
    expect(SecondLook.looks.said(screen)).toEqual([depth.title]);
    SecondLook.looks.elsewhere();
    expect(Words.passage(['Look for your father', 'To learn: who took the cart.'])).toBe(
      'Look for your father. To learn: who took the cart.');
  });
  it('says how deep in levels', () => {
    expect(Depth.said(1)).toBe('1 level down');
    expect(Depth.said(4)).toBe('4 levels down');
    expect(readFileSync('web/reader/stage/stage.tsx', 'utf8')).toContain('Depth.where(frame.screen.place)');
  });
});
