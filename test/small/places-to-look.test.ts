import { expect, test } from 'bun:test';
import { Looks, type Fact, type Line } from '../../scripts/looks/looks';

// What there is to look at on a page, as it is counted (DR-631, OR-13797; scripts/looks/looks): of lines laid by hand.
class Laid {
  private static n = 0;
  static line(text: string, [x, y, w]: [number, number, number], more: Partial<Line> = {}): Line {
    return { rect: [x, y, w, 20], at: Laid.n++, text, size: 16, ...more };
  }
}
const facts: Fact[] = [{ id: 'the place', says: 'store' }, { id: 'the coin', says: '\\b6 coin\\b', bears: 'buy' }];

test('what stands together is one place to look, and a column is another beside it', () => {
  const head = Laid.line('The store', [100, 50, 200]), under = Laid.line('Porthalen', [100, 80, 120]);
  const told = Laid.line('Sacks stand on the floor.', [600, 50, 400], { ground: 1 });
  const rows = [0, 1, 2].map(i => Laid.line(`To the ${i}`, [600, 150 + i * 60, 100], { row: true, ground: 2 + i }));
  const mark = Laid.line('', [1200, 700, 44], { size: 0 });
  const boxes = Looks.boxes([head, under, told, ...rows, mark]);
  expect(boxes).toEqual([[100, 50, 200, 50], [600, 50, 400, 20], [600, 150, 100, 140], [1200, 700, 44, 20]]);
  expect(Looks.columns(boxes)).toBe(2);
  expect(Looks.sizes([head, { ...under, size: 12 }, mark])).toEqual([12, 16]);
});

test('a fact said twice, or with no row that turns on it, is counted, and a telling is not', () => {
  const head = Laid.line('The store', [0, 0, 100]), coin = Laid.line('6 coin', [0, 200, 100]);
  const told = Laid.line('The store is as you left it, and smells of meal.', [0, 100, 100]);
  expect(Looks.twice([head, told, coin], facts)).toEqual([]);
  expect(Looks.twice([head, told, coin, Laid.line('At the store', [0, 300, 100])], facts)).toEqual(['the place']);
  expect(Looks.idle([head, told, coin], facts)).toEqual(['the coin']);
  expect(Looks.idle([head, told, coin, Laid.line('Buy a cloak', [0, 300, 100], { row: true })], facts)).toEqual([]);
});

test('the worse of a page\'s sizes is held, a count to the letter and a wait within a tenth of a second', () => {
  const line = Laid.line('The store', [0, 0, 100]), looked = { page: 'place', dress: 'painted', facts };
  const counts = Looks.counts([{ ...looked, size: '1280x800', lines: [line], wait: { came: 100, read: 310 } },
    { ...looked, size: '390x844', lines: [line, Laid.line('6 coin', [0, 400, 100])] }]);
  expect(counts).toMatchObject({ 'painted.place.boxes': 2, 'painted.place.idle': 1, 'painted.place.wait': 300 });
  expect(Looks.over(counts, { ...counts, 'painted.place.wait': 200 })).toEqual([]);
  expect(Looks.over(counts, { ...counts, 'painted.place.boxes': 1 })).toEqual(['looks.painted.place.boxes: 2, held at 1']);
});
