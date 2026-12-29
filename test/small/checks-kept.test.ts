import { afterEach, describe, expect, it } from 'bun:test';
import { Caches, CheckedActions, ChecksKept, ModuleCompiler, ModuleParser, ParseCache, type Module,
  type ParseStorage } from 'kyr-lang';
import { RuntimeCapabilities } from '../../src/campaign/runtime-capabilities';

// The checks kept by content written beside the parses (OR-8386), so that a new process passes what an earlier one
// checked: here a store of a map, and the new process its caches let go and its module read again as objects of its
// own. Passed only where each lookup answers as it did and the capabilities are the same by content; refused, where a
// lookup does not, in the words of a check that never met it (the oracle's).
const kyr = (n: number) => `Module m "m" {
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Entity bell: fact "A bell.".
  Relation rung(entity).
  Entity rope: fact "A rope.".
  Action ring(actor: group, site: place) "Ring the bell ${n}" { Requires at(actor, site). On success { Assert rung(bell). } }
  Rule toll when rung(bell) says "It tolls ${n}." { Retract rung(bell). }
  Observe hush at yard when rung(bell) "The {rope} hangs still, ${n}.".
  Goal false.
}`;
const read = (n: number): Module => {
  const m = ModuleParser.parse(kyr(n));
  return { ...m, kinds: [...new Set([...m.kinds, 'place', 'group', 'fact', 'good', 'clock'])],
    relations: [...m.relations, { name: 'at', types: ['entity', 'entity'], exclusive: false }] };
};
const checked = (m: Module, capabilities = RuntimeCapabilities.signatures) => {
  try { new ModuleCompiler(capabilities, false).validate(m); return 'held'; }
  catch (e) { return (e as Error).message; }
};
const was = ParseCache.store, { rest } = ChecksKept;
// One process checks the module and writes its checks; the next begins with nothing but the store.
const begun = (n: number) => {
  const kept = new Map<string, Module>();
  const store: ParseStorage = { get: k => kept.get(k), set: (k, v) => { kept.set(k, v); }, edition: `spec-${n}` };
  ParseCache.store = store;
  ChecksKept.forget();
  expect(checked(read(n))).toBe('held');
  ChecksKept.flush();
  Caches.clear('process');
  ChecksKept.forget();
};
const counted = (m: Module, capabilities = RuntimeCapabilities.signatures) => {
  const before = { ...CheckedActions.counts }, said = checked(m, capabilities);
  return [said, CheckedActions.counts.alike - before.alike, CheckedActions.counts.fresh - before.fresh];
};
afterEach(() => { CheckedActions.oracle = false; ParseCache.store = was; ChecksKept.forget();
  Reflect.set(ChecksKept, 'rest', rest); });
describe('a declaration checked in an earlier process', () => {
  it('is passed on the check kept in the store, its capabilities the same by content', () => {
    const n = Math.random();
    begun(n);
    expect(counted(read(n), [...RuntimeCapabilities.signatures])).toEqual(['held', 3, 0]);
  });
  it('is checked afresh under other capabilities', () => {
    const n = Math.random();
    begun(n);
    expect(counted(read(n), RuntimeCapabilities.signatures.slice(1))[1]).toBe(0);
  });
  it('is refused where a lookup answers otherwise, as a check that never met it is', () => {
    const n = Math.random(), lost = (m: Module) => ({ ...m, entities: m.entities.filter(e => e.id !== 'rope') });
    begun(n);
    const said = checked(lost(read(n)));
    CheckedActions.oracle = true;
    expect(said).toBe(checked(lost(read(n))));
    expect(said).toContain('rope');
  });
  // Written whole each time, a few checks beside many had cost the whole table's writing after every small world
  // (OR-13306): written once a tenth of it is new.
  it('is written with the rest once a tenth of the table is new, and not for a few beside many', async () => {
    const wrote: number[] = [], rested = () => Bun.sleep(12);
    Reflect.set(ChecksKept, 'rest', 2);
    ParseCache.store = { get: () => undefined, edition: 'spec-worth',
      set: (_, v) => { wrote.push((v as unknown as { rows: unknown[] }).rows.length); } };
    ChecksKept.forget();
    const add = (from: number, n: number) => {
      for (let i = from; i < from + n; i++) { ChecksKept.add(`check ${i}`, { joined: false, cap: '', noted: [] }); }
    };
    add(0, 40); await rested();
    add(40, 3); await rested();
    expect(wrote).toEqual([40]);
    add(43, 2); await rested();
    expect(wrote).toEqual([40, 45]);
  });
});
