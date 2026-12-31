import { describe, expect, it } from 'bun:test';
// The parser first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { type Brought, type Module, ModuleLine, ModuleParser, World } from 'kyr-lang';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { LineKept } from '../../src/process/line-kept';
import { ProcessNeeds } from '../../src/process/process-needs';

// What a page had read of a module stands in the module joined from it, where what joined says nothing of what was read
// (OR-13895): the ways and what bars them (LineKept), and what each aim waits on (NeedsKept). A story that came into
// the country behind the hill had let all of it go.
const shared = `Kind thing. Kind place. Kind passage. Kind fact. Relation at(thing, place) exclusive.
  Relation connects(passage, place, place). Relation mended(thing). Relation wet(thing). Relation knows(thing, fact).`;
const yard = ModuleParser.parse(`Module y "Y" { ${shared}
  Entity party: thing "you". Entity gate: thing "the gate". Entity yard: place "the yard". Entity lane: place "the lane".
  Entity door: passage "the door". Entity word: fact "The gate is off.".
  Initially Assert at(party, yard). Initially Assert connects(door, yard, lane).
  Rule dries when wet(gate) { Assert mended(gate). }
  Objective mend when not mended(gate) "Mend the gate.". Goal false. }`);
// A story of its own, and what it says of the yard's.
const story = (says = '') => ModuleParser.parse(`Module s "S" { ${shared} Entity gate: thing "the gate".
  Entity door: passage "the door". Entity word: fact "The gate is off.". Entity tinker: thing "the tinker".
  Entity cart: thing "his cart". Rule soaks when wet(cart) { Assert mended(cart). } ${says} Goal false. }`);
const joined = (from: Module, own: Module, by: Partial<Brought> = {}): Module => {
  const imports = new Set(['gate', 'door', 'word']), had = new Set(from.entities.map(e => e.id));
  const to = { ...from, entities: [...from.entities, ...own.entities.filter(e => !had.has(e.id))],
    rules: [...from.rules ?? [], ...own.rules ?? []],
    observations: [...from.observations ?? [], ...own.observations ?? []] };
  ModuleLine.joined(from, to, { own, imports, words: false, ...by });
  return to;
};
describe('what is kept along a line of modules', () => {
  it('is handed on to the module joined, and kept once', () => {
    const line = new LineKept<string>('ways'), base = { ...yard }, was = line.of(base).set('door', 'open');
    const next = joined(joined(base, story()), story());
    expect(line.of(next)).toBe(was);
    expect(line.of(base).size).toBe(0);
  });
  it('is let go where what joined says something of a way or of what bars it, or brings a word of the rules', () => {
    const of = (own: Module, by: Partial<Brought> = {}) => {
      const line = new LineKept<string>('ways'), base = { ...yard };
      line.of(base).set('door', 'open');
      return line.of(joined(base, own, by)).size;
    };
    expect(of(story())).toBe(1);
    expect(of(story('Observe barred at door as barrier when true "A cart stands across it.".'))).toBe(0);
    expect(of(story(), { words: true })).toBe(0);
    const line = new LineKept<string>('ways'), base = { ...yard }, unsaid = { ...yard };
    line.of(base).set('door', 'open');
    ModuleLine.joined(base, unsaid);
    expect(line.of(unsaid).size).toBe(0);
  });
  it('is a node\'s own only where the node is of the ways', () => {
    const times = { ways: 0, said: 0 }, base = { ...yard }, w = new World(base).apply(base.initial);
    const read = (what: 'ways' | 'said') => (world: World) => { times[what]++; return world.related('connects').length; };
    const ways = new PresenterNode<string, number>('ways', { read: read('ways'), joins: true });
    const said = new PresenterNode<string, number>('said', { read: read('said') });
    for (const world of [w, w.withModule(joined(base, story()))]) {
      expect([ways.of(world, 'yard'), said.of(world, 'yard')]).toEqual([1, 1]);
    }
    expect(times).toEqual({ ways: 1, said: 2 });
  });
  // A long journey had kept what every page read of every country it had grown through (OR-13895): four gigabytes.
  it('is no two modules\' of one line, whether it is handed on or not', () => {
    for (const handed of ['ways', 'each'] as const) {
      const line = new LineKept<string>(handed), base = { ...yard }, next = joined(base, story(), { words: true });
      line.of(base).set('door', 'open');
      expect([line.of(next).size, line.of(base).size]).toEqual([handed === 'each' ? 1 : 0, 0]);
    }
  });
});
describe('what an aim waits on', () => {
  const waits = (own?: Module) => {
    const base = { ...yard }, aim = base.objectives![0]!, was = ProcessNeeds.of(base, aim, 'down');
    return { was, now: own ? ProcessNeeds.of(joined(base, own), aim, 'down') : was };
  };
  const calls = (own: Module) => waits(own).now.calls.map(c => `${c.name}(${c.args.join()})`);
  it('stands where what joined brings none of it about', () => {
    const { was, now } = waits(story());
    expect(now).toBe(was);
    expect(now.calls.map(c => `${c.name}(${c.args.join()})`)).toEqual(['mended(gate)', 'wet(gate)']);
  });
  it('is read again where something that joined would bring it about', () => {
    expect(calls(story('Rule tinks when at(tinker, ?p) and wet(cart) { Assert mended(gate). }'))).toContain('wet(cart)');
  });
});
