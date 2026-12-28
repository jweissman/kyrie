import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// One row, and the buttons written beside it (OR-13297; the owner, 28 December: "exactly one page-level template, as
// well as menu-action item component and button"). The one row exists: every act of a menu is ChoiceRow's, drawn at
// some sixty places and written once. No one button does: what is pressed and is no row (a rail's mark, a quiet word,
// a way back, a card) is a <button> written out where it stands, each with a class of its own. Counted from the
// painted page's and the Spectrum's source on 28 December; the count only falls, as each is drawn by the one atom.
const root = join(import.meta.dir, '../..');
const files = [...new Glob('web/reader/**/*.tsx').scanSync(root)].sort();
const written = files.flatMap(file => [...readFileSync(join(root, file), 'utf8').matchAll(/<button\b/g)].map(() => file));
const BUTTONS_WRITTEN = 46, FILES_WRITING = 29;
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
});
