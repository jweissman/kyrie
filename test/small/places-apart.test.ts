import { expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import countries from '../../data/adventures/countries.json';

// No two countries or settlements of the adventures a new life has on its map (countries.json) are called alike (the
// owner, 21 December: "we shouldn't produce worlds with dupicate POI names at the world level"; OR-9213). The world
// gate counts every named place of a hundred worlds each night; this reads the adventures' own text. Pelle had been
// a country and its village (29 December: every one of a hundred new worlds).
it('no country or settlement of the adventures is called as another is', () => {
  const root = `${import.meta.dir}/../..`, named = new Map<string, string[]>();
  const placed = countries.countries.map(c => c.bundle.split('/')[0]!);
  for (const path of new Glob(`data/adventures/{${placed.join(',')}}/*.kyr`).scanSync({ cwd: root })) {
    for (const [, id, name] of readFileSync(`${root}/${path}`, 'utf8')
      .matchAll(/\bPlace (\w+) "([^"]+)" is (?:region|settlement)\b/g)) {
      named.set(name!, [...named.get(name!) ?? [], `${path.split('/')[2]!} ${id!}`]);
    }
  }
  expect(named.size).toBeGreaterThan(40);
  expect([...named].filter(([, places]) => places.length > 1)).toEqual([]);
});
