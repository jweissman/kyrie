import { expect, test } from 'bun:test';
import { ArenaWell } from '../web/arenas/arena-well';
import type { Frame } from '../web/arenas/arena-painter';
import { SolidPainter } from '../web/solids/solid-painter';

// The trees of a place, about whoever fights under them (Frame.opens).
const told = { well: [800, 500, 300, 0], rows: [0, 90, 28, Infinity], eye: [0, 0, 80, 1400] };
const storeys = { view: { scale: 80 } } as Frame['storeys'] & object;
type Told = Readonly<Record<string, readonly number[]>>;
const left = (to: Told, [off, down, high]: readonly [number, number, number]): number => {
  const [x, y, wide, open] = to.well!;
  return ArenaWell.left({ at: [x!, y!], wide: wide!, open: open!, row: to.rows![2]!, up: to.bough![0]! },
    [x! + off * 80, y! + down * 80], high, { at: 28 + down });
};

test('in a fight a crown is open about whoever plays, behind them too, and softly at its edge', () => {
  const open = SolidPainter.crowned(told, { opens: { at: [10, 28], reach: 7 }, storeys });
  for (const at of [[0, 0, 3], [4.8, 0, 3], [0, -4.8, 3], [-3, 3, 2.5]] as const) {
    expect(left(open, at)).toBeCloseTo(0, 1);
  }
  const edge = [5.5, 6, 6.5, 7].map(far => left(open, [far, 0, 3]));
  expect(edge).toEqual(edge.toSorted((a, b) => a - b));
  expect([edge[0]! < 0.5, left(open, [8.5, 0, 3]), left(open, [1, 0, 1.3])]).toEqual([true, 1, 1]);
});
test('in a walk what is before whoever plays is open close about them, and what is behind them is whole', () => {
  const near = SolidPainter.crowned(told, { storeys });
  const leaves = ([[0, 1, 4], [0, -1, 4], [3, 1, 4]] as const).map(at => left(near, at));
  expect(leaves.map(n => +n.toFixed(2))).toEqual([0, 1, 1]);
  const [x, y] = told.well, wide = (open: number): number =>
    SolidPainter.crowned({ ...told, well: [x!, y!, 448, open] }, { storeys }).well![2]!;
  expect([wide(0), wide(0.5), wide(1)]).toEqual([192, 320, 448]);
});
