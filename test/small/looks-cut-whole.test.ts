import { expect, it } from 'bun:test';
import monsters from '../../data/catalog/monsters.json';
import { GlanceLines } from '../../src/presentation/glance-lines';
import { Sentences } from '../../src/presentation/sentences';

// What a creature looks like is said by its first clause as it is met, and never by half of one: "A heavy man-shaped
// body of worked stuff (clay." had stood on the page over the wood golem (impatient-presser-v3-4, P84; OR-10882).
it('cuts no creature\'s looks inside its brackets', () => {
  const species = Object.values(monsters.species as unknown as Record<string, { looks?: string }>);
  const looks = species.flatMap(m => m.looks ?? []);
  expect(looks.length).toBeGreaterThan(50);
  const cut = looks.map(l => GlanceLines.clause(Sentences.split(l)[0]!));
  expect(cut.filter(l => l.split('(').length !== l.split(')').length)).toEqual([]);
  expect(cut).toContain('A heavy man-shaped body of worked stuff (clay, stone, iron)');
});
