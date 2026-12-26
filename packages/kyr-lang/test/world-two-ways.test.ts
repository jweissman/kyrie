import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { World } from '../src/world';
import type { Call, Change, Entity, Signature, WorldDefinition } from '../src/world-definition';

// One small country opened two ways (OR-11897): an inn and a store on a road that is tolled, once of values alone, as a
// generator would hand them over (World's own file is all that way needs: test/world-alone, test/language-alone), and
// once of Kyr by the ordinary binder. They are the same world: who and what there is, the facts it begins with, what is
// answered of it, and what one change changes.
class Country {
  static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  static set(name: string, of: string, value: number): Change {
    return { kind: 'set', call: this.call(name, of), value: { kind: 'number', value } };
  }
  private static place(id: string, name: string): Entity { return { id, type: 'place', name }; }
  private static signature(name: string, ...types: string[]): Signature { return { name, types, exclusive: false }; }
  static values(): World<WorldDefinition> {
    const tolled = { kind: 'and' as const, left: this.call('joins', '?road', 'a', 'b'), right: this.call('kept', '?by', '?road') };
    return new World<WorldDefinition>({
      entities: [this.place('inn', 'the Bell'), this.place('store', 'the store'),
        { id: 'road', type: 'road', name: 'the low road' }, { id: 'keeper', type: 'person', name: 'the toll-keeper' }],
      relations: [this.signature('joins', 'road', 'place', 'place'), this.signature('kept', 'person', 'road')],
      measures: [this.signature('stock', 'place'), this.signature('price', 'place')],
      queries: [{ name: 'tolled', parameters: [{ name: 'a', type: 'place' }, { name: 'b', type: 'place' }], body: tolled }],
    }).apply([{ kind: 'assert', call: this.call('joins', 'road', 'inn', 'store') },
      { kind: 'assert', call: this.call('kept', 'keeper', 'road') }, this.set('stock', 'store', 6), this.set('price', 'store', 3)]);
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
  // The places a road joins that somebody keeps the toll of.
  static tolled(this: void, w: World<WorldDefinition>): unknown[] {
    return [...w.solve(Country.call('tolled', '?a', '?b'), {})].map(b => [b['?a'], b['?b']]);
  }
  static declared({ module: m }: World<WorldDefinition>): unknown[] {
    return [...[m.relations, m.measures].map(all => all.map(({ name, types }) => [name, types])),
      m.entities.map(({ id, type, name }) => [id, type, name])];
  }
}
describe('a small country opened of values, and of Kyr', () => {
  const values = Country.values(), kyr = Country.kyr();
  it('has the same people and places, of the same kinds, and may hold the same facts', () => {
    expect(Country.declared(kyr)).toEqual(Country.declared(values));
  });
  it('is the same world as it begins, and answers alike', () => {
    expect([kyr.sameAs(values), values.sameAs(kyr)]).toEqual([true, true]);
    expect([kyr, values].map(Country.tolled)).toEqual([[['inn', 'store']], [['inn', 'store']]]);
    expect([kyr, values].map(w => [w.number(Country.call('stock', 'store')), w.number(Country.call('price', 'store'))]))
      .toEqual([[6, 3], [6, 3]]);
  });
  it('is changed alike: the keeper gone, the road is tolled by nobody, and one delta says the other\'s', () => {
    const freed: Change[] = [{ kind: 'retract', call: Country.call('kept', 'keeper', 'road') }, Country.set('price', 'store', 2)];
    const [a, b] = [kyr.apply(freed), values.apply(freed)] as const, delta = a.delta(kyr);
    expect([Country.tolled(a), Country.tolled(b), a.sameAs(b)]).toEqual([[], [], true]);
    expect(delta).toEqual(b.delta(values));
    expect(delta.changes.map(c => `${c.sign} ${c.name}`).sort()).toEqual(['+ price', '- kept', '- price']);
    // And each made of the other's facts, as one would be opened from what the other kept.
    expect(new World<WorldDefinition>(values.module, a.snapshot).sameAs(b)).toBe(true);
  });
});
