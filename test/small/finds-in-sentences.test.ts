import { expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

// "Where the sound of the running water goes: the old overflow culvert, under silt": a place heard before it is seen
// was told, on being found, in no sentence (six second outings, 27 December: OR-12530). Whatever is found is told in
// one: nothing found begins as a question that is never asked.
const found = (of: unknown): string[] => !of || typeof of !== 'object' ? [] : Object.entries(of).flatMap(([key, value]) =>
  key === 'found' && typeof value === 'string' ? [value] : found(value));
it('tells each thing found in the deeps in a sentence', () => {
  const all = [...new Glob('data/generation/deep/*.json').scanSync()]
    .flatMap(f => found(JSON.parse(readFileSync(f, 'utf8'))));
  expect(all.length).toBeGreaterThan(10);
  expect(all.filter(t => /^(where|what|who|whose|how|why|when)\b[^.?]*:/i.test(t))).toEqual([]);
});
