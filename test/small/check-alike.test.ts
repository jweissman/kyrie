import { afterEach, describe, expect, it } from 'bun:test';
import { CheckedActions, ModuleCompiler, ModuleParser, type Module } from 'kyr-lang';
import { RuntimeCapabilities } from '../../src/campaign/runtime-capabilities';

// A declaration the same as one checked before is passed on that one's check (OR-8386): a module read again from a
// store that copies, or lowered afresh at each start from what was kept, is its own objects every time, and its every
// act, rule and observation had been checked whole again. Passed only where each lookup the check made answers as it
// did, by the same rule; refused, where one does not, in the words of a check that never met it (the oracle's).
const kyr = (n: number) => `Module m "m" {
  Place yard "the yard" is room at 0, 0 outdoors.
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
const checked = (m: Module) => {
  try { new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(m); return 'held'; }
  catch (e) { return (e as Error).message; }
};
afterEach(() => { CheckedActions.oracle = false; });
describe('a declaration the same as one checked before', () => {
  it('is passed on that one\'s check, read again as objects of its own', () => {
    const n = Math.random();
    expect(checked(read(n))).toBe('held');
    const before = { ...CheckedActions.counts };
    expect(checked(read(n))).toBe('held');
    expect([CheckedActions.counts.alike - before.alike, CheckedActions.counts.fresh - before.fresh]).toEqual([3, 0]);
  });
  it('is refused where a lookup answers otherwise, as a check that never met it is', () => {
    const n = Math.random(), lost = (m: Module) => ({ ...m, entities: m.entities.filter(e => e.id !== 'rope') });
    checked(read(n));
    const said = checked(lost(read(n)));
    CheckedActions.oracle = true;
    expect(said).toBe(checked(lost(read(n))));
    expect(said).toContain('rope');
  });
  it('is checked whole under the oracle', () => {
    const n = Math.random();
    checked(read(n));
    CheckedActions.oracle = true;
    const before = { ...CheckedActions.counts };
    checked(read(n));
    expect(CheckedActions.counts.alike - before.alike).toBe(0);
  });
});
