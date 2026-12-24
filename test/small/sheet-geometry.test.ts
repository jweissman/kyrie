import { describe, expect, it } from 'bun:test';
import { SheetGeometry, type Piece } from '../../scripts/contact-sheet-geometry';
import { Pressable } from '../support/pressable';

// The frame's geometry census (OR-8297): the breaches of one page's measured pieces, as the contact sheets reckon them
// (scripts/contact-sheet-geometry.ts), each kind once a pair of slots.
describe('the frame\'s geometry census', () => {
  const piece = (slot: string, kind: Piece['kind'], rect: Piece['rect']): Piece => ({ slot, kind, rect, where: 'div' });
  it('names a line of the narrative under the title block, once for the pair however many lines', () => {
    const found = SheetGeometry.breaches({ pieces: [piece('title', 'ground', [100, 60, 400, 140]),
      piece('narrative', 'text', [120, 180, 300, 24]), piece('narrative', 'text', [120, 204, 300, 24])] });
    expect(found.breaches.map(b => [b.kind, b.slots])).toEqual([['text', ['narrative', 'title']]]);
    expect(found.slots).toEqual(['narrative', 'title']);
  });
  it('names a mark of the rail over a row of the menu, and a touch outside the safe zone', () => {
    const found = SheetGeometry.breaches({ zone: [40, 80, 320, 680], pieces: [piece('menu', 'touch', [40, 600, 320, 48]),
      piece('rail', 'touch', [330, 620, 44, 44]), piece('header', 'touch', [10, 10, 40, 40])] });
    expect(found.breaches.map(b => `${b.kind} ${b.slots.join('/')}`).sort())
      .toEqual(['outside header', 'overlap menu/rail', 'outside rail'].sort());
  });
  it('lets pieces of one slot overlap, and two slots touch at an edge', () => {
    const found = SheetGeometry.breaches({ pieces: [piece('menu', 'ground', [0, 0, 100, 100]),
      piece('menu', 'text', [10, 10, 50, 20]), piece('rail', 'touch', [99, 0, 40, 40])] });
    expect(found.breaches).toEqual([]);
  });
  it('names two lines of one slot drawn over each other, not the lines of one paragraph that touch', () => {
    const found = SheetGeometry.breaches({ pieces: [piece('unslotted', 'text', [80, 100, 300, 24]),
      piece('unslotted', 'text', [80, 108, 400, 24]), piece('narrative', 'text', [80, 300, 300, 24]),
      piece('narrative', 'text', [80, 321, 300, 24])] });
    expect(found.breaches.map(b => `${b.kind} ${b.slots.join('/')}`)).toEqual(['text unslotted']);
    expect(found.slots).toEqual(['narrative']);
  });
  // The four axiom made structural (OR-8367): a thing drawn as a menu row (.choice-row) stands in the menu or the rail,
  // nowhere else (the book's way back and the sky's All twelve had been rows of the header and the background).
  it('names a thing drawn as a menu row anywhere but the menu or the rail', () => {
    const row = (slot: string, rect: Piece['rect']): Piece => ({ ...piece(slot, 'touch', rect), row: true });
    const found = SheetGeometry.breaches({ pieces: [row('menu', [640, 200, 480, 44]), row('rail', [960, 680, 40, 40]),
      row('header', [128, 600, 400, 36]), row('background', [128, 560, 200, 36])] });
    expect(found.breaches.map(b => `${b.kind} ${b.slots.join('/')}`)).toEqual(['row header', 'row background']);
  });
  // Menu rows are the frame's alone (OR-8545): what is pressed on a page outside its menu and its rail is a breach,
  // whatever it is drawn as, but what is named with why (Pressable).
  it('names a thing pressed anywhere but the menu or the rail, unless it is named with why', () => {
    const found = SheetGeometry.breaches({ pieces: [piece('menu', 'touch', [640, 200, 480, 44]),
      { ...piece('narrative', 'touch', [128, 300, 88, 88]), stray: true, text: 'A candle' },
      piece('narrative', 'touch', [128, 600, 40, 20])] });
    expect(found.breaches).toEqual([{ kind: 'stray', slots: ['narrative'], where: 'narrative touch div "A candle"' }]);
    expect(Pressable.allowed.filter(([, why]) => why.length < 20)).toEqual([]);
  });
  // A line cut across its middle at a column's foot, nothing saying it goes on (OR-9801): the two the design review
  // met, the sheet's right column at 1920x1440 and the plates carried at 1280x800, each at its window's foot.
  it.each([[1920, 1440, 'and did not come out'], [1280, 800, 'A bedroll']] as const)(
    'names a line cut by its own box at the foot of %d by %d with nothing to say there is more', (width, height, text) => {
      const left = width / 2 + 80, found = SheetGeometry.breaches({ pieces: [
        piece('narrative', 'text', [left, height - 60, 300, 24]),
        { ...piece('narrative', 'text', [left, height - 36, 300, 11]), cut: true, text }] });
      expect(found.breaches).toEqual([{ kind: 'cut', slots: ['narrative'], where: `narrative text div "${text}"` }]);
    });
  // A row's words one line, and the rows of one menu one height (OR-8558, OR-8485).
  it('names a row\'s words on two lines, and rows of one list of unequal height, a quiet control apart', () => {
    const line = (node: number, top: number): Piece => ({ ...piece('menu', 'text', [660, top, 300, 20]), node, title: true });
    const row = (menu: number | undefined, top: number, h: number): Piece => ({ ...piece('menu', 'touch', [640, top, 480, h]),
      row: true, ...menu === undefined ? {} : { menu } });
    const even = SheetGeometry.breaches({ pieces: [line(1, 212), line(2, 258), row(0, 200, 46), row(0, 246, 46),
      row(undefined, 292, 36)] });
    expect(even.breaches).toEqual([]);
    const broken = SheetGeometry.breaches({ pieces: [line(1, 212), line(1, 232), row(0, 200, 46), row(0, 246, 66)] });
    expect(broken.breaches.map(b => `${b.kind} ${b.slots.join('/')}`)).toEqual(['wrap menu', 'height menu']);
    // A row cut by the frame's foot is of its own height still (the go lens at 390: its last row past the foot).
    const cut = SheetGeometry.breaches({ pieces: [row(0, 700, 46), { ...row(0, 750, 10), tall: 46 }] });
    expect(cut.breaches).toEqual([]);
  });
});
