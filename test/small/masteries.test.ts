import { expect, test } from 'bun:test';
import { Charms } from '../../src/rules/charms';
import { Masteries } from '../../src/rules/masteries';

// A mastery takes away a limit, and nothing else (DR-737, OR-14366).
test('without one there is room for what there always was, and with it for one more', () => {
  const of = { masteries: ['second' as const, 'third' as const] };
  expect([Masteries.spells({}, 4), Masteries.spells(of, 4), Masteries.signatures({}), Masteries.signatures(of),
    Masteries.signatures({ masteries: ['twice'] })]).toEqual([4, 5, 1, 1, 2]);
  const grafts = { web: ['fork', 'echo', 'widen'] as ('fork' | 'echo' | 'widen')[] };
  expect([Charms.valid({ grafts }), Charms.valid({ grafts, ...of })]).toEqual([false, true]);
});
test('none is had twice, and none that there is not', () => {
  expect([Masteries.valid({ masteries: ['third', 'third'] }), Masteries.valid({ masteries: ['none' as never] }),
    Masteries.valid({ masteries: ['third'] })]).toEqual([false, false, true]);
});
