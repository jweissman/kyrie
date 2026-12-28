import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { SpellLines } from '../../src/presentation/spell-lines';

// What an ability does is said a clause to a kind of thing done, however many times over it is done: a monk's flurry
// had read "A weapon blow at one foe, and a weapon blow at one foe, and …", four times (backstage, 28 December).
describe('what an ability does, in a line', () => {
  it('counts the blows of a flurry, and says no clause of any ability twice', () => {
    const lines = Content.abilities.map(a => ({ id: a.id, said: SpellLines.of(a) }));
    expect(lines.length).toBeGreaterThan(100);
    expect(lines.find(l => l.id === 'flurry_of_blows')?.said).toMatch(/^(Two|Three|Four) weapon blows at one foe$/);
    const twice = lines.filter(l => {
      const clauses = l.said.toLowerCase().split(', and ');
      return new Set(clauses).size < clauses.length;
    });
    expect(twice).toEqual([]);
  });
});
