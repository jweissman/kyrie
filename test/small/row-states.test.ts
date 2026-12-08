import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { ColourCensus } from '../support/colour-census';

// The one row's states (row.css; OR-1135, OR-4854): at rest a faint ground, the keys' row and the considered one
// deeper, pressed or taken deeper still. The rest ground had been one rule of the same weight set after the states, and
// so held every row at its rest ground lit, pressed and taken alike: the keys' row and a press were shown by the words
// alone (found on the title's and a first place's sheets, 30 November). Under the hand, its ground a little deeper in
// its own tone; and its mark, the Atlas's indicator, the same in every state of the hand, the keys and a press (the
// owner's play, 9 December, OR-8093: "it should always just be rendered the same regardless of hover states").
const css = readFileSync('web/reader/row.css', 'utf8');
const rules = [...ColourCensus.rules(css)];
const at = (test: (r: { selector: string; body: string }) => boolean) => rules.findIndex(test);
describe('the one row\'s states', () => {
  it('sets the rest ground before the states it must never outweigh', () => {
    const rest = at(r => /background-color: color-mix\(in oklab, var\(--row-tone\) 4%/.test(r.body));
    const lit = at(r => /\[data-considered\]\):not/.test(r.selector) && /var\(--row-lit\)/.test(r.body));
    const pressed = at(r => /:active, \[data-taken\]\):not/.test(r.selector) && /var\(--row-press\)/.test(r.body));
    expect([rest, lit, pressed].every(i => i >= 0)).toBe(true);
    expect(rest).toBeLessThan(lit);
    expect(rest).toBeLessThan(pressed);
    // And no later rule of a row's ground at rest stands after them.
    expect(rules.slice(lit).filter(r => /var\(--row-tone\) 4%/.test(r.body))).toEqual([]);
  });
  it('answers the hand by its ground, a little deeper in its own tone, never by its mark', () => {
    const hover = rules.filter(r => /:hover/.test(r.selector) && /\.choice-row/.test(r.selector));
    expect(hover.map(r => [r.selector.includes('row-mark'), r.body.trim()]))
      .toEqual([[false, 'background-color: color-mix(in oklab, var(--row-tone) var(--row-hover), transparent);']]);
  });
  it('draws the indicator the same at rest, under the hand, at the keys and pressed, in every stylesheet', () => {
    // A state of the hand, the keys or a press in a rule's selector, and its subject the row's mark (or a way's row,
    // whose edge is its mark): none, the mark's light, filter, colour and shadow set by what it is alone. The
    // Spectrum's bars keep the ZX grammar of their own (inverse video, a held row's cell outlined; spectrum.css).
    const state = /:hover|:focus|:active|\.sel\b|\[data-considered\]|\[data-taken\]/;
    const marks = /(\.row-mark|\.prism-bar)(?![\w-])[^,>~+ ]*$|\.wf-row[^ ,>~+]*$/;
    const found = readdirSync('web/reader').filter(f => f.endsWith('.css') && f !== 'spectrum.css')
      .flatMap(f => [...ColourCensus.rules(readFileSync(`web/reader/${f}`, 'utf8'))]
        .flatMap(r => r.selector.split(/,(?![^(]*\))/).map(one => ({ f, one: one.trim(), body: r.body })))
        .filter(({ one, body }) => state.test(one) && marks.test(one)
          && /opacity|filter|box-shadow|(^|[^-])color|background|outline|transition/.test(body)
          && !/^\.wf-row:(hover|focus-visible)$/.test(one)));
    expect(found.map(({ f, one }) => `${f}: ${one}`)).toEqual([]);
  });
});
