import { describe, expect, it } from 'bun:test';
import { HaystackCensus, type Census } from '../../scripts/haystack-census';
import { HeldNumbers } from '../../scripts/held-numbers';
import { Rulings } from '../../scripts/rulings';

// What haystack is told of beside the rows (OR-14096): each ruling by its number, with its standing and what it says;
// and the names it holds us to.
describe('what haystack is told', () => {
  const page = `# Decisions
Each entry reads as below.
## Product
### DR-042 · One held: the fifth dress · 2026-11-28 · ~~superseded~~

Each treatment **drawn** as [one](a.md).
Superseded by: DR-321, DR-400. Rows: OR-1.
## Done
- DR-063 · The repairs · 2026-12-02: The title's ways in.
### DR-676 · The stories first · 2026-12-31 · active, in part (DR-700)

${'A sentence of it. '.repeat(80)}`;
  it('of a ruling: its title, how it stands, what replaced it, and its words as far as a screen of them', () => {
    const [old, met, now] = Rulings.all(page);
    expect(old).toEqual({ id: 'DR-042', title: 'One held: the fifth dress', date: '2026-11-28', state: 'superseded',
      section: 'Product', line: 4, by: 'DR-321, DR-400',
      text: 'Each treatment drawn as one. Superseded by: DR-321, DR-400. Rows: OR-1.' });
    expect(met).toMatchObject({ id: 'DR-063', state: 'done', section: 'Done', text: 'The title\'s ways in.' });
    expect(now).toMatchObject({ id: 'DR-676', state: 'active', besides: 'in part (DR-700)' });
    expect([now!.section, now!.text.endsWith('it. …'), now!.text.length < 920]).toEqual([undefined, true, true]);
  });
  it('of each number counted, what holds it and where; and of one held and counted no more, that it is none', () => {
    const ledger = { 'layers.a -> b': { direction: 'min', value: 1 }, 'gold.coin': { direction: 'max', value: 9 },
      'horizons.rules': { direction: 'min', value: 24 } } as const;
    const told = HeldNumbers.beside({ 'horizons.rules': 23, 'layers.c -> d': 1 }, ledger,
      '{\n  "gold.coin": 9,\n  "horizons.rules": 24,\n  "layers.a -> b": 1\n}');
    expect(told.map(r => [r.name, r.value, r.direction, r.held, r.line])).toEqual([['horizons.rules', 23, 'lower', 24, 3],
      ['layers.a -> b', 0, 'lower', 1, 4], ['layers.c -> d', 1, 'lower', 0, 1]]);
    // One that came to nothing and has no line is told of at none, and comes back as a rise (canon-reads, 31 December).
    const [back, none] = HeldNumbers.beside({ 'layers.c -> d': 1 }, {}, '', ['layers.c -> d', 'layers.e -> f']);
    expect([back, none].map(r => [r!.name, r!.value, r!.held])).toEqual([['layers.c -> d', 1, 0], ['layers.e -> f', 0, 0]]);
  });
  it('holds a row and a ruling once named for ever, and a name made of a title for as long as the title stands', () => {
    const of = (...items: string[]): Census => ({ items, pins: [], capabilities: [] });
    expect(HaystackCensus.next(of('OR-1', 'OR-2', 'talk/says-so', 'talk/asks'), of('OR-2', 'talk/asks', 'talk/asks-twice',
      'DR-1')).items).toEqual(['DR-1', 'OR-1', 'OR-2', 'talk/asks', 'talk/asks-twice']);
  });
});
