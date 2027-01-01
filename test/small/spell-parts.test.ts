import { expect, test } from 'bun:test';
import { SpellBook } from '../../src/looks/spell-book';
import { SpellCast } from '../../web/effects/grammar/spell-cast';
import { substances } from '../../web/effects/substances';

// A coherent grammar of effects (DR-714, OR-14319): a spell is a shape, a substance and a meaning, read from the spell.
const book = SpellBook.book(), abilities = SpellBook.abilities();
const of = (key: string): string => {
  const { parts } = book.find(s => s.key === key)!;
  return `${parts?.shape} ${parts?.of} ${parts?.means}`;
};

test('a spell is told by what the book says of it', () => {
  const told = { 'fireball': 'burst fire harm', 'cone-of-cold': 'cone cold harm', 'lightning-bolt': 'line lightning harm',
    'wall-of-stone': 'wall earth help', 'cure-light-wounds': 'touch light help', 'hold-person': 'touch mind hindrance',
    'solid-fog': 'spread air hindrance', 'summon-monster-i': 'calling force help', 'fly': 'touch air help' };
  expect(Object.fromEntries(Object.keys(told).map(k => [k, of(k)]))).toEqual(told);
});

test('nine in ten of the spells there are, and more, are drawn by the rule alone', () => {
  for (const all of [book, abilities]) {
    expect(all.filter(s => s.parts && !s.hand).length / all.length).toBeGreaterThan(0.9);
    expect(all.filter(s => !s.parts).every(s => s.why)).toBe(true);
  }
});

test('each is drawn at every moment of it, in whole numbers, and then is gone', () => {
  for (const { key, parts } of book) {
    if (!parts) { continue; }
    const cast = { key, parts, from: [2, 2] as const, up: 0.8, to: [7, 4] as const, since: 0 };
    for (const name of ['gathered', 'gone', 'struck', 'left', 'over'] as const) {
      const { drawn, lights } = SpellCast.at(cast, { name, part: 0.5 });
      const numbers = drawn.flatMap(d => [...d.at, d.long, d.wide, d.come, d.strong, d.high ?? 0, d.way ?? 0]);
      expect(drawn.length).toBeGreaterThan(0);
      expect(numbers.every(Number.isFinite)).toBe(true);
      expect(lights.every(l => substances[l.substance])).toBe(true);
    }
  }
  const { parts } = book.find(s => s.key === 'fireball')!;
  expect(SpellCast.of({ key: 'f', parts: parts!, from: [2, 2], up: 1, to: [7, 4], since: 9 }).drawn).toEqual([]);
});
