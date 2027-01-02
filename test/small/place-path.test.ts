import { expect, test } from 'bun:test';
import { PlacePath } from '../../scripts/arenas/place-path';

// The path that a walked place is measured by (DR-753, OR-14424).
test('a place is measured at stops far from each other, and only where one can come on foot', () => {
  // Ten squares by four, with a wall across at the seventh that leaves three beyond it out.
  const squares = PlacePath.squares([0.5, 0.5], ([x, y]) => x > 0 && x < 10 && y > 0 && y < 4 && Math.floor(x) !== 6);
  expect(squares).toHaveLength(24);
  expect(squares.every(([x]) => x < 6)).toBe(true);
  const stops = PlacePath.stops(squares, 4);
  expect(stops.slice(0, 2)).toEqual([[0.5, 0.5], [5.5, 3.5]]);
  const between = stops.flatMap(([x, y], i) => stops.slice(i + 1).map(([a, b]) => Math.hypot(x - a, y - b)));
  expect(Math.min(...between)).toBeGreaterThanOrEqual(3);
  expect(PlacePath.stops(squares, 4)).toEqual(stops);
  expect(PlacePath.stops(squares.slice(0, 2), 4)).toHaveLength(2);
});
