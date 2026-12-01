import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ColourCensus } from '../support/colour-census';

// The one row's states (row.css; OR-1135, OR-4854): at rest a faint ground, the keys' row and the considered one
// deeper, pressed or taken deeper still. The rest ground had been one rule of the same weight set after the states, and
// so held every row at its rest ground lit, pressed and taken alike: the keys' row and a press were shown by the words
// alone (found on the title's and a first place's sheets, 30 November). Under the hand, the row's mark comes to its
// full light and nothing else: its ground and words are the keys' and the press's.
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
  it('answers the hand by the row\'s mark alone, at its full light', () => {
    const hover = rules.filter(r => /:hover/.test(r.selector) && /\.choice-row/.test(r.selector));
    expect(hover.map(r => [r.selector.endsWith('> .row-mark'), r.body.trim()])).toEqual([[true, 'opacity: 1;']]);
  });
});
