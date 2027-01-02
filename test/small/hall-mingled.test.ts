import { expect, test } from 'bun:test';
import type { Thing } from '../../web/arenas/arena-painter';
import type { Placed } from '../../web/effects/figure-sheet';
import { type Go, Mingled } from '../../web/effects/mingled';
import type { Piece } from '../../web/effects/spells/piece';

// A hundred people are drawn in as few goes of the card's as one, except where a thing stands before somebody
// (OR-14180): what is drawn over them is still drawn after them.
const thing = (key: string, x: number, y: number): Thing => ({ key, at: [x, y], up: 0, cut: [0, 0, 20, 40],
  foot: [10, 40], unit: 10 }) as unknown as Thing;
const somebody = (id: string, x: number, y: number): Placed => ({ one: { id, at: [x, y] },
  to: [x * 10 - 8, y * 10 - 15, x * 10 + 8, y * 10 + 3] }) as unknown as Placed;
const named = ({ kind, all }: Go): string[] => kind === 'people' ? all.map(p => p.one.id)
  : kind === 'loose' ? all.map(t => t.key) : all.map(() => kind);
const view = { x: 0, y: 0, scale: 10, wide: 999, tall: 999 };
const goes = (loose: Thing[], people: Placed[], among: Piece[] = []): string[][] =>
  Mingled.goes({ loose, people }, among, view).map(named);

test('people among things far from them are all drawn in one go, and so are the things', () => {
  const people = Array.from({ length: 100 }, (_, i) => somebody(`p${i}`, 40 + i % 10 * 3, 5 + i));
  const all = goes([thing('urn', 2, 20), thing('stool', 9, 60)], people);
  expect(all).toEqual([people.map(p => p.one.id), ['urn', 'stool']]);
});
test('a thing that stands before somebody is drawn after them, and whoever is nearer still after it', () => {
  expect(goes([thing('far', 5, 4), thing('near', 5, 6)], [somebody('one', 5, 5), somebody('two', 5, 7)]))
    .toEqual([['far'], ['one'], ['near'], ['two']]);
});

// And with the pieces of spells among them: forty foes alight are two goes, unless one stands before another's flame.
const flame = (x: number, y: number): Piece => ({ of: 'fireBody', at: [x, y], box: [-0.5, 0, 0.5, 2] }) as unknown as Piece;

test('people alight who are far from one another are drawn in one go, and all their flames in another', () => {
  const rows = Array.from({ length: 40 }, (_, i) => i);
  expect(goes([], rows.map(i => somebody(`p${i}`, 5 + i * 3, 5 + i)), rows.map(i => flame(5 + i * 3, 5 + i))))
    .toEqual([rows.map(i => `p${i}`), rows.map(() => 'fireBody')]);
});
test('whoever stands before a flame is drawn after it', () => {
  expect(goes([], [somebody('far', 5, 5), somebody('near', 5, 5.5)], [flame(5, 5)]))
    .toEqual([['far'], ['fireBody'], ['near']]);
});
test('a ribbon is over all that it goes across, and a kind is taken up again only past what it would be drawn over', () => {
  const ribbon = { of: 'fireJet', at: [9, 9], box: [0, 0, 0, 0], line: [{ at: [1, 5], up: 0 }, { at: [9, 9], up: 0 }] };
  const all = [flame(5, 7), ribbon as unknown as Piece, flame(30, 9), flame(5, 9)];
  expect(Mingled.pieces(all, view).map(go => go.all)).toEqual([[all[0], all[2]], [all[1]], [all[3]]] as Piece[][]);
});
