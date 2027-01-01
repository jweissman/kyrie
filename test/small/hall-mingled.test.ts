import { expect, test } from 'bun:test';
import type { Thing } from '../../web/arenas/arena-painter';
import type { Placed } from '../../web/effects/figure-sheet';
import { Mingled } from '../../web/effects/mingled';
import type { Piece } from '../../web/effects/spells/piece';

// A hundred people are drawn in as few goes of the card's as one, except where a thing stands before somebody
// (OR-14180): what is drawn over them is still drawn after them.
const thing = (key: string, x: number, y: number): Thing => ({ key, at: [x, y], up: 0, cut: [0, 0, 20, 40],
  foot: [10, 40], unit: 10 }) as unknown as Thing;
const somebody = (id: string, x: number, y: number): Placed => ({ one: { id, at: [x, y] },
  to: [x * 10 - 8, y * 10 - 15, x * 10 + 8, y * 10 + 3] }) as unknown as Placed;
const goes = (things: Thing[], people: Placed[]): string[][] =>
  Mingled.goes(things, people, { x: 0, y: 0, scale: 10, wide: 999, tall: 999 })
    .map(go => [...go.loose.map(t => t.key), ...go.people.map(p => p.one.id)]);

test('people among things far from them are all drawn in one go, after the things', () => {
  const people = Array.from({ length: 100 }, (_, i) => somebody(`p${i}`, 40 + i % 10 * 3, 5 + i));
  const all = goes([thing('urn', 2, 20), thing('stool', 9, 60)], people);
  expect(all).toEqual([['urn', 'stool', ...people.map(p => p.one.id)]]);
});
test('a thing that stands before somebody is drawn after them, and whoever is nearer still after it', () => {
  expect(goes([thing('far', 5, 4), thing('near', 5, 6)], [somebody('one', 5, 5), somebody('two', 5, 7)]))
    .toEqual([['far', 'one'], ['near', 'two']]);
});

// And with the pieces of spells among them: forty foes alight are one go, unless one stands before another's flame.
const flame = (x: number, y: number): Piece => ({ of: 'fireBody', at: [x, y], box: [-0.5, 0, 0.5, 2] }) as unknown as Piece;
const amid = (people: Placed[], flames: Piece[]): [string[], number][] =>
  Mingled.amid({ loose: [], people }, flames, { x: 0, y: 0, scale: 10, wide: 999, tall: 999 })
    .map(go => [go.people.map(p => p.one.id), go.among.length]);

test('people alight who are far from one another are drawn in one go, with all their flames', () => {
  const rows = Array.from({ length: 40 }, (_, i) => i);
  expect(amid(rows.map(i => somebody(`p${i}`, 5 + i * 3, 5 + i)), rows.map(i => flame(5 + i * 3, 5 + i))))
    .toEqual([[rows.map(i => `p${i}`), 40]]);
});
test('whoever stands before a flame is drawn after it', () => {
  expect(amid([somebody('far', 5, 5), somebody('near', 5, 5.5)], [flame(5, 5)])).toEqual([[['far'], 1], [['near'], 0]]);
});
