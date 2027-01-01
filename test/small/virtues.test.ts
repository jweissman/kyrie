import { expect, test } from 'bun:test';
import { Charms } from '../../src/rules/charms';
import { virtueNames, Virtues } from '../../src/rules/virtues';

// Two virtues in a run at the most, and none of them twice (DR-737, OR-14370).
test('one has two at the most, each once, and none that there is not', () => {
  const [one, two, three] = virtueNames;
  expect([[one, two], [one, one], [one, two, three], ['none' as never]].map(virtues => Charms.valid({ virtues })))
    .toEqual([true, false, false, false]);
  expect([Virtues.has({ virtues: [one] }, one), Virtues.has({ virtues: [one] }, two), Virtues.has(undefined, one)])
    .toEqual([true, false, false]);
});
