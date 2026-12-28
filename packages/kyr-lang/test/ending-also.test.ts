import { describe, expect, it } from 'bun:test';
import { Endings, ModuleParser, World } from 'kyr-lang';
import { KyrRest } from '../src/kyr-rest';

// What an ending tells besides, where more holds of how it was reached (OR-12860): its own words first, then each that
// holds, in the order written, and none that comes to hold afterwards.
const source = (...so: string[]) => `Module r "R" {
  Kind group. Kind ending. Kind clock. Entity party: group "the company". Entity clock: clock "the clock".
  Relation reached(ending). Measure watch(clock).
  Relation home(group). Relation paid(group). Relation kept(group).
  Ending back "Back" when home(party) "It is in its bed." also when paid(party) "The barn is built again."
    also when kept(party) "Nobody says who paid.".
  ${so.map(f => `Initially Assert ${f}(party).`).join(' ')}
  Goal true.
}`;
const reached = (...so: string[]) => {
  const m = ModuleParser.parse(source(...so)), { world } = KyrRest.settle(new World(m).apply(m.initial), m.rules ?? []);
  return { m, world, lines: Endings.reached(world)?.lines };
};
describe('what an ending tells besides', () => {
  it('is told after its words, each where it holds, in the order written', () => {
    expect(reached('home').lines).toEqual(['It is in its bed.']);
    expect(reached('home', 'kept').lines).toEqual(['It is in its bed.', 'Nobody says who paid.']);
    expect(reached('home', 'kept', 'paid').lines)
      .toEqual(['It is in its bed.', 'The barn is built again.', 'Nobody says who paid.']);
  });
  it('is not told of what comes to hold after the ending was reached', () => {
    const { m, world } = reached('home');
    const later = world.apply(ModuleParser.parse(source('home', 'paid')).initial)
      .apply([{ kind: 'set', call: { kind: 'call', name: 'watch', args: ['clock'] }, value: { kind: 'number', value: 9 } }]);
    expect(Endings.reached(KyrRest.settle(later, m.rules ?? []).world)?.lines).toEqual(['It is in its bed.']);
  });
});
