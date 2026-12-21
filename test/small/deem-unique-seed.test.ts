import { describe, expect, it } from 'bun:test';
import { Generator, Table, Template } from 'deem';

// KX-02: Deem's lookupUnique once fell back to Math.random, so a template drawing unique names (the Orsino registry's
// forenames) was not deterministic. It now draws from the runtime's seeded stream, as lookup and select do.
const names = (seed: string): string[] => {
  const setting = {
    names: new Table('names', 'kind').group('default', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']),
    person: new Template('person', { __no_id: true, name: '=lookupUnique(names, default)' }),
  };
  const options = { __setting: setting, __deemRuntime: Template.bootstrapDeem({ seed }, setting) };
  return [1, 2, 3, 4].map(() => (Generator.gen('person', options) as { name: string }).name);
};

describe('Deem\'s unique draws', () => {
  it('draws the same unique names from the same seed', () => {
    const first = names('kx-02');
    expect(names('kx-02')).toEqual(first);
    expect(new Set(first).size).toBe(4);
  });
});
