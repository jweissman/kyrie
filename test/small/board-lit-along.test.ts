import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { BoardKnowing } from '../../web/reader/board/board-knowing';
import { HexGrid } from '../../web/reader/board/hex-grid';

// Each hex lit as the journey's mark passes it (OR-6180, held by no spec since TR-21; the owner's play of 18
// November, OR-112: "not all at the end"): the country a journey came to know arrives along its way, the hexes the mark
// passes first lit first and the last hex last, and is remembered as known, so that the map drawn after does not bring
// it in again. The board's mask drawn on a canvas that draws nothing: what is lit is the knowing's own reading.
const was = { document: globalThis.document };
const pen = new Proxy({}, { get: () => () => undefined, set: () => true });
beforeAll(() => {
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) } });
});
afterAll(() => { Object.assign(globalThis, { document: was.document }); });

// A strip of eight hexes, the company at its west end, the journey walked east to its far end.
const grid = new HexGrid(8, 1), way = [0, 1, 2, 3, 4, 5, 6, 7];
// When each hex is first known, read every twentieth of a second as the board's arrivals go on.
const lit = (knowing: BoardKnowing): Map<number, number> => {
  const at = new Map<number, number>();
  for (let t = 0; t <= 10; t += 0.05) {
    knowing.arrive(t);
    for (const c of grid.cells) { if (!at.has(c) && knowing.known(c)) { at.set(c, t); } }
  }
  return at;
};

describe('the board lit along a journey', () => {
  it('lights each hex the journey came to know as the mark passes it, the first passed first, not all at the end', () => {
    const knowing = new BoardKnowing(grid, [0], 'along-strip', 0);
    knowing.settle();
    expect(grid.cells.filter(c => knowing.known(c))).toEqual([0]);
    knowing.along(way, way, 0, 3000);
    const at = lit(knowing);
    expect([...at.keys()].sort((a, b) => a - b)).toEqual(way);
    // Each hex on the way lit no sooner than the one before it, and the far end well after the first step.
    for (let i = 2; i < way.length; i++) { expect(at.get(way[i]!)!).toBeGreaterThanOrEqual(at.get(way[i - 1]!)!); }
    expect(at.get(7)! - at.get(1)!).toBeGreaterThan(2);
    // Midway through the walk, the hexes passed are lit and those ahead are not yet.
    const half = new BoardKnowing(grid, [0], 'along-half', 0);
    half.settle(); half.along(way, way, 0, 3000); half.arrive(1.6);
    expect([half.known(1), half.known(2), half.known(6), half.known(7)]).toEqual([true, true, false, false]);
  });
  it('remembers what was lit, so the map drawn after brings none of it in again', () => {
    const knowing = new BoardKnowing(grid, [0], 'along-kept', 0);
    knowing.settle(); knowing.along(way, way, 0, 3000); lit(knowing);
    const after = new BoardKnowing(grid, way, 'along-kept', 7);
    expect(after.arriving).toBe(false);
    expect(grid.cells.every(c => after.known(c))).toBe(true);
  });
});
