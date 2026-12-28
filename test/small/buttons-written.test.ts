import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// One row, and the buttons written beside it (OR-13297; the owner, 28 December: "exactly one page-level template, as
// well as menu-action item component and button"). The one row exists: every act of a menu is ChoiceRow's, drawn at
// some sixty places and written once. No one button does: what is pressed and is no row (a rail's mark, a quiet word,
// a way back, a card) is a <button> written out where it stands, each with a class of its own. Counted from the
// painted page's and the Spectrum's source on 28 December; the count only falls, as each is drawn by the one atom.
// The atom is Pressable (web/reader/pressable.tsx), in two forms so far, a rail's mark and a quiet word: eight of the
// forty-six are drawn by it, its own button counted with the rest.
const root = join(import.meta.dir, '../..');
const files = [...new Glob('web/reader/**/*.tsx').scanSync(root)].sort();
const written = files.flatMap(file => [...readFileSync(join(root, file), 'utf8').matchAll(/<button\b/g)].map(() => file));
const BUTTONS_WRITTEN = 39, FILES_WRITING = 27;
describe('the buttons of the page', () => {
  it('writes the one row once, and draws it everywhere', () => {
    expect(written.filter(f => f === 'web/reader/stage/choice-row.tsx').length).toBe(1);
    const drawn = files.reduce((n, f) => n + (readFileSync(join(root, f), 'utf8').match(/<ChoiceRow\.\w+/g) ?? []).length, 0);
    expect(drawn).toBeGreaterThan(50);
  });
  it('writes no more buttons out by hand than it did, and in no more files', () => {
    expect(written.length, 'a button written out: draw it by the one row, or the atom once there is one (OR-13297)')
      .toBeLessThanOrEqual(BUTTONS_WRITTEN);
    expect(written.length, 'fewer are written out: lower BUTTONS_WRITTEN').toBe(BUTTONS_WRITTEN);
    expect(new Set(written).size).toBeLessThanOrEqual(FILES_WRITING);
  });
  it('draws a rail\'s mark and a quiet word by the one atom, and writes neither class on a button by hand', () => {
    const source = (f: string) => readFileSync(join(root, f), 'utf8');
    expect(written.filter(f => f === 'web/reader/pressable.tsx').length).toBe(1);
    const drawn = files.reduce((n, f) => n + (source(f).match(/<Pressable\.View form="(mark|word)"/g) ?? []).length, 0);
    expect(drawn).toBeGreaterThanOrEqual(8);
    // The Spectrum's diamond is its own cell's, with the painted mark's class for its ring: counted, and left.
    const byHand = files.filter(f => !f.startsWith('web/reader/spectrum/'))
      .filter(f => /<button[^>]*className=["{`]+(rail-mark|quiet-word)\b/.test(source(f)));
    expect(byHand).toEqual([]);
  });
});
