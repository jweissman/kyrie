import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { World } from '../src/world';
import type { Call, Change, Entity, Signature, WorldDefinition } from '../src/world-definition';

// One small country opened two ways (OR-11897): an inn and a store on a road that is tolled, once of values alone, as a
// generator would hand them over (World's own file is all that way needs: test/world-alone, test/language-alone), and
// once of Kyr by the ordinary binder. They are the same world: who and what there is, the facts it begins with, what is
// answered of it, and what one change changes.
const call = (name: string, ...args: string[]): Call => ({ kind: 'call', name, args });
const set = (name: string, of: string, value: number): Change => ({ kind: 'set', call: call(name, of),
  value: { kind: 'number', value } });
class Country {
  private static place(id: string, name: string): Entity { return { id, type: 'place', name }; }
  private static signature(name: string, ...types: string[]): Signature { return { name, types, exclusive: false }; }
  static values(): World<WorldDefinition> {
    const tolled = { kind: 'and' as const, left: call('joins', '?road', 'a', 'b'), right: call('kept', '?by', '?road') };
    return new World<WorldDefinition>({
      entities: [this.place('inn', 'the Bell'), this.place('store', 'the store'), { id: 'road', type: 'road', name: 'the low road' },
        { id: 'keeper', type: 'person', name: 'the toll-keeper' }],
      relations: [this.signature('joins', 'road', 'place', 'place'), this.signature('kept', 'person', 'road')],
      measures: [this.signature('stock', 'place'), this.signature('price', 'place')],
      queries: [{ name: 'tolled', parameters: [{ name: 'a', type: 'place' }, { name: 'b', type: 'place' }], body: tolled }],
    }).apply([{ kind: 'assert', call: call('joins', 'road', 'inn', 'store') },
      { kind: 'assert', call: call('kept', 'keeper', 'road') }, set('stock', 'store', 6), set('price', 'store', 3)]);
  }
  static kyr(): World<WorldDefinition> {
    const module = ModuleParser.parse(`Module low_road "The low road" {
      Kind place. Kind person. Kind road.
      Relation joins(road, place, place). Relation kept(person, road).
      Measure stock(place). Measure price(place).
      Entity inn: place "the Bell". Entity store: place "the store". Entity road: road "the low road".
      Entity keeper: person "the toll-keeper".
      Query tolled(a: place, b: place) means joins(?road, a, b) and kept(?by, ?road).
      Initially Assert joins(road, inn, store). Initially Assert kept(keeper, road).
      Initially Set stock(store) to 6. Initially Set price(store) to 3.
      Goal true.
    }`);
    return new World<WorldDefinition>(module).apply(module.initial);
  }
}
const pairs = (w: World<WorldDefinition>) => [...w.solve(call('tolled', '?a', '?b'), {})].map(b => [b['?a'], b['?b']]);
describe('a small country opened of values, and of Kyr', () => {
  const values = Country.values(), kyr = Country.kyr();
  it('has the same people and places, of the same kinds, and may hold the same facts', () => {
    const declared = ({ module: m }: World<WorldDefinition>) => [m.entities.map(({ id, type, name }) => [id, type, name]),
      [m.relations, m.measures].map(all => all.map(({ name, types }) => [name, types]))];
    expect(declared(kyr)).toEqual(declared(values));
  });
  it('is the same world as it begins, and answers alike', () => {
    expect([kyr.sameAs(values), values.sameAs(kyr)]).toEqual([true, true]);
    expect([kyr, values].map(pairs)).toEqual([[['inn', 'store']], [['inn', 'store']]]);
    expect([kyr, values].map(w => [w.number(call('stock', 'store')), w.number(call('price', 'store'))]))
      .toEqual([[6, 3], [6, 3]]);
  });
  it('is changed alike: the keeper gone, the road is tolled by nobody, and the one delta says the other\'s', () => {
    const freed: Change[] = [{ kind: 'retract', call: call('kept', 'keeper', 'road') }, set('price', 'store', 2)];
    const [a, b] = [kyr.apply(freed), values.apply(freed)] as const, delta = a.delta(kyr);
    expect([pairs(a), pairs(b), a.sameAs(b)]).toEqual([[], [], true]);
    expect(delta).toEqual(b.delta(values));
    expect(delta.changes.map(c => `${c.sign} ${c.name}`).sort()).toEqual(['+ price', '- kept', '- price']);
    // And each made of the other's facts, as one would be opened from what the other kept.
    expect(new World<WorldDefinition>(values.module, a.snapshot).sameAs(b)).toBe(true);
  });
});
