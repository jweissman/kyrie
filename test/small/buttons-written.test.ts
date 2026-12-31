import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// One row and one button (OR-13359; the owner, 28 December: "exactly one page-level template, as well as menu-action
// item component and button"; DR-535, DR-536). Every act of a menu is ChoiceRow's, drawn at some sixty places and
// written once; an engine's choice, in the row's look or a glyph's, is Act.View's, which the row draws by; the
// Spectrum's row is ZxRows'. What is pressed and is no row is Pressable's (web/reader/pressable.tsx): a button is
// written in those four places and nowhere else on the page. 46 were written out in 29 files on the morning of
// 28 December.
// The atom has two doors. View draws the forms whose look is its own, a rail's mark and a quiet word. Own draws a
// pressed thing whose look is still its component's (a card, a tile, a likeness); those are counted
// here and the count only falls, as a look becomes a form (OR-13373).
const root = join(import.meta.dir, '../..');
const files = [...new Glob('web/reader/**/*.tsx').scanSync(root)].sort();
const source = (f: string) => readFileSync(join(root, f), 'utf8');
const count = (of: RegExp) => files.reduce((n, f) => n + (source(f).match(of) ?? []).length, 0);
const written = files.flatMap(file => [...source(file).matchAll(/<button\b/g)].map(() => file));
const OWN_LOOKS = 32;
describe('the buttons of the page', () => {
  it('writes the one row once, and draws it everywhere', () => {
    expect(written.filter(f => f === 'web/reader/stage/choice-row.tsx').length).toBe(1);
    expect(count(/<ChoiceRow\.\w+/g)).toBeGreaterThan(50);
  });
  it('writes a button in four places and no other: the choice, the row, the Spectrum\'s row and the one atom', () => {
    expect(written, 'a button written out: draw it by ChoiceRow or by Pressable').toEqual(['web/reader/pressable.tsx',
      'web/reader/spectrum/zx-rows.tsx', 'web/reader/stage/act.tsx', 'web/reader/stage/choice-row.tsx']);
  });
  it('draws a rail\'s mark and a quiet word by the one atom, and writes neither class on a button by hand', () => {
    // Nine since the Spectrum's diamond, a mark, went (DR-631).
    expect(count(/<Pressable\.View form="(mark|word)"/g)).toBeGreaterThanOrEqual(9);
    // Neither class is handed to the atom's other door either: a mark or a quiet word is a form, in both dresses.
    const classed = /<(button|Pressable\.Own)[^>]*className=["{`]+(rail-mark|quiet-word)\b/;
    const byHand = files.filter(f => classed.test(source(f)));
    expect(byHand).toEqual([]);
  });
  it('draws no more pressed things by a look of their own than it did', () => {
    const own = count(/<Pressable\.Own\b/g);
    expect(own, 'a pressed thing with a look of its own: draw it in a form of the atom\'s (OR-13373)')
      .toBeLessThanOrEqual(OWN_LOOKS);
    expect(own, 'fewer have a look of their own: lower OWN_LOOKS').toBe(OWN_LOOKS);
  });
});
