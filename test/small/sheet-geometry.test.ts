import { describe, expect, it } from 'bun:test';
import { SheetGeometry, type Piece } from '../../scripts/contact-sheet-geometry';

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
});
