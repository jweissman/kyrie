import { describe, expect, it } from 'bun:test';
// The parser first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { Caches, ModuleParser, KeptReading, ModuleWriter, World } from 'kyr-lang';
import { KeptParts } from '../../src/presentation/kept-parts';
import { Shut } from '../../src/presentation/shut';

// What a step of play keeps (25 November: a walk had kept some 1.5 MB a step, 195 → 347 MB over 100 steps of iscoed).
// A reading kept from one world to the next holds what it read of the world, never the world: two thousand groundings
// kept, most never asked again, had each held the world it was made in, and each world every fact list it had written
// (63 worlds held at step 100). And the parts of the page are kept only while lately asked for: a journey's search,
// kept by the place it set out from, had been kept for every place a walk planned from.
const m = ModuleParser.parse(`Module k "K" { Kind thing. Relation at(thing, thing). Relation sent(thing).
  Entity reeve: thing "the reeve". Entity miller: thing "the miller". Entity mill: thing "the mill".
  Entity green: thing "the green". Initially Assert at(reeve, green). Initially Assert at(miller, green). }`);
const call = ModuleWriter.call;
class Graph {
  // Whether anything reachable from a value is a world.
  static holdsWorld(value: unknown, seen = new Set<unknown>()): boolean {
    if (value instanceof World) { return true; }
    if (!value || typeof value !== 'object' || seen.has(value)) { return false; }
    seen.add(value);
    const parts = value instanceof Map ? [...value.keys(), ...value.values()]
      : value instanceof Set ? [...value] : Object.values(value);
    return parts.some(p => Graph.holdsWorld(p, seen));
  }
}
describe('a reading kept from one world to the next', () => {
  it('holds no world, as it holds across worlds and is found stale', () => {
    const w0 = new World(m).apply(m.initial), read = KeptReading.read(w0, () => w0.related('at', 'reeve').length);
    const kept = read.kept!;
    expect(kept.picks?.get('at')).toBeDefined();
    expect(Graph.holdsWorld(kept)).toBe(false);
    // Something it did not read written, and something of what it read it did not pick: it holds, and holds no world.
    const w1 = w0.apply([{ kind: 'assert', call: call('sent', 'reeve') }]);
    expect(KeptReading.holds(w1, kept)).toBe(true);
    const w2 = w1.apply([{ kind: 'retract', call: call('at', 'miller', 'green') },
      { kind: 'assert', call: call('at', 'miller', 'mill') }]);
    expect(KeptReading.holds(w2, kept)).toBe(true);
    expect(Graph.holdsWorld(kept)).toBe(false);
    // What it picked written: stale.
    const w3 = w2.apply([{ kind: 'retract', call: call('at', 'reeve', 'green') },
      { kind: 'assert', call: call('at', 'reeve', 'mill') }]);
    expect(KeptReading.holds(w3, kept)).toBe(false);
  });
});
describe('the parts of the page kept', () => {
  it('are those lately asked for', () => {
    const w = new World(m).apply(m.initial);
    let reads = 0;
    const part = (key: string) => KeptParts.of(w, key, '', () => { reads++; return w.related('at', 'reeve').length; });
    part('first');
    for (let i = 0; i < KeptParts.lately; i++) { part(`other ${i}`); }
    expect(reads).toBe(KeptParts.lately + 1);
    part(`other ${KeptParts.lately - 1}`);
    expect(reads).toBe(KeptParts.lately + 1);
    part('first');
    expect(reads).toBe(KeptParts.lately + 2);
  });
});
describe('the caches\' registry', () => {
  // A registered cache holds its keys strongly, and every memo keyed weakly by a module (the presenter graph's entries,
  // a module's indices) lives as long as the module does: the tellers of a fact, kept by module, had held the last four
  // of them and all that hung on them, 1.1 MB a turn of the experience gate's walk (OR-10140: 921 -> 2109 KB).
  it('keys nothing by a module or a world, the tellers of a fact by its acts', () => {
    const tells = (n: number) => ModuleParser.parse(`Module t${n} "T" { Kind thing. Relation knows(thing, thing).
      Relation toldBy(thing, thing, thing). Entity reeve: thing "the reeve". Entity mill: thing "the mill".
      Action ask "Ask the reeve" { Requires true. On success { Assert toldBy(actor, reeve, mill). } } }`);
    const tellings = (m: World['module']) => (Shut as unknown as Record<'tellings', (m: World['module']) => unknown>)
      .tellings(m);
    const modules = [1, 2, 3].map(tells), found = modules.map(tellings);
    expect(found.every(f => f instanceof Map && f.has('mill'))).toBe(true);
    // The same acts, the same tellers.
    expect(tellings(modules[0]!)).toBe(found[0]);
    const holder = (key: unknown) => key instanceof World
      || !!key && typeof key === 'object' && 'actions' in key && 'entities' in key;
    const holding = Caches.each().filter(c => [...c.keys()].some(holder)).map(c => c.name);
    expect(Caches.each().some(c => c.name === 'tellers' && c.size > 0)).toBe(true);
    expect(holding).toEqual([]);
  });
});
