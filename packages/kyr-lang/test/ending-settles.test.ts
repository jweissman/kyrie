import { describe, expect, it } from 'bun:test';
import { Endings, ModuleParser, World } from 'kyr-lang';
import { KyrRest } from '../src/kyr-rest';

// An ending reads the world as its watch leaves it, wherever it is written among the module's rules (OR-8614): the
// Light on Scarth Holm's crossing, raised to a scene and so written after its endings, had come a watch after them,
// and the walk out over the causeway ended on no ending at all.
const source = `Module r "R" {
  Kind group. Kind ending. Entity party: group "the company".
  Relation reached(ending).
  Relation ashore(group). Relation crossed(group).
  Ending out "Everyone Out" when crossed(party) "You come off the causeway.".
  Rule crossing when ashore(party) and not crossed(party) { Assert crossed(party). }
  Initially Assert ashore(party).
  Goal true.
}`;
describe('an ending written before what brings it about', () => {
  it('is come to in the watch that brings it about', () => {
    const m = ModuleParser.parse(source);
    const { world } = KyrRest.settle(new World(m).apply(m.initial), m.rules ?? []);
    expect(Endings.reached(world)?.title).toBe('Everyone Out');
  });
});
