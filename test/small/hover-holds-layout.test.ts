import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

// Hovering a row never moves a row (the owner, 1 December, late: "Hovering on different options should never change
// the position of menu action items … we should try to forbid any reflow that does that"; OR-6600, after OR-2550).
// The cheap rung under the browser's (test/hover-holds-browser): no rule of the page's stylesheets that applies under
// the hand, the keys or a row considered (:hover, :focus, :focus-visible, :focus-within, [data-considered], a lit
// row) sets what lays a box out (its display, size, margins, padding, border's width, font's size or weight, its
// place, its content): a state is drawn by ink, ground, outline and shadow alone. The few that do are named here with
// why they move nothing; the list only shrinks.
class States {
  static readonly state = /:hover|:focus(-visible|-within)?\b|\[data-considered\]|\.lit\b/;
  static readonly layout = new RegExp('^(display|(min-|max-)?(height|width)|margin(-\\w+)?|padding(-\\w+)?'
    + '|border(-(top|bottom|left|right))?(-width)?|font(-size|-family|-weight)?|letter-spacing|line-height|word-spacing'
    + '|white-space|position|top|left|right|bottom|inset|flex(-\\w+)?|grid(-\\w+)?|gap|row-gap|column-gap|content'
    + '|order|float|text-indent)$');
  // Each one stands where nothing moves for it, and why.
  static readonly exempt: Record<string, string> = {
    // The card's wash is its ::before, absolutely placed over it (frame.css .creation .card::before).
    'frame.css | .creation .card:is(:hover, :focus-visible, :active)::before': 'an absolutely placed wash',
    // The chips' border stays 0 as it is unhovered (reader.css, the phone's rule).
    'reader.css | .character .can .chips button:hover, .character .can .chips button[aria-pressed="true"]': 'the same border',
    // An SVG text's size in the observatory's own drawing: no box of the page.
    'creation.css | .observatory.zoomed .obs-sign.lit .obs-name': 'an SVG label inside a fixed canvas',
    // The board's keys, said while the board itself has the keys: placed absolutely over the board's foot.
    'book.css | .field-land.board:has(canvas:focus-visible)::after': 'an absolutely placed overlay',
    'book.css | .field-land.board:has(canvas:focus-visible) .board-keys': 'an absolutely placed overlay',
    'book.css | .field-map:has(.field-land.board canvas:focus-visible) .plan': 'the plan made room for the board\'s keys',
  };
  static found(): string[] {
    const out = new Set<string>();
    for (const file of [...new Glob('web/reader/**/*.css').scanSync('.')].sort()) {
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = m[1]!.trim().replace(/\s+/g, ' ');
        if (selector.startsWith('@') || !States.state.test(selector)) { continue; }
        const set = m[2]!.split(';').map(d => d.split(':')[0]!.trim()).filter(p => States.layout.test(p));
        if (set.length) { out.add(`${file.replace(/^web\/reader\//, '')} | ${selector}`); }
      }
    }
    return [...out];
  }
}

describe('a row under the hand or the keys', () => {
  it('is drawn by ink and ground alone: no state rule lays a box out again', () => {
    const found = States.found();
    expect(found.filter(f => !(f in States.exempt))).toEqual([]);
  });
  it('keeps no exemption that no longer stands', () => {
    const found = new Set(States.found());
    expect(Object.keys(States.exempt).filter(k => !found.has(k))).toEqual([]);
  });
});
