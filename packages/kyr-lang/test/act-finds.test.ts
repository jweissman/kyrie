import { describe, expect, it } from 'bun:test';
import { ActFinds, KyrInterpreter, World } from 'kyr-lang';

// What an act writes by is what its Requires finds, as a rule's is by its condition (OR-11240: an act that retracted
// at(lamp, ?p) told its Result and changed nothing). An act is done once, so of two answers it writes neither, and says
// which variable. The reference's reading; the host's is held to the same in test/small/at-moves.
class Found {
  static readonly module = (KyrInterpreter.check(`Module w "W" {
    Kind thing. Relation lit(place). Place hall "the hall" is room at 0, 0. Place yard "the yard" is room at 1, 0.
    Entity lamp: thing "a lamp". Company party "You" of 1 at hall. Initially Assert at(lamp, hall).
    Action take(actor: group) "Take the lamp" { Requires at(lamp, ?p). On success { Retract at(lamp, ?p). } }
    Action light(actor: group) "Light both" { On success { Assert lit(hall). Assert lit(yard). } }
    Action snuff(actor: group) "Snuff the hall's" { Requires lit(hall). On success { Retract lit(hall). } }
    Action douse(actor: group) "Put out the light" { Requires lit(?p).
      On success { If at(actor, ?p), Assert at(lamp, ?p). Retract lit(?p). } }
    Goal false. }`) as { module: World['module'] }).module;
  static readonly start = KyrInterpreter.start(Found.module);
  static ids(at: KyrInterpreter): string[] { return at.offered().map(a => a.id); }
}
describe('an act', () => {
  it('writes by what its condition finds, its guards with it', () => {
    expect(Found.start.take('take(party)').trace.changed).toEqual(['- at(lamp, hall)']);
    const left = Found.start.take('light(party)').next.take('snuff(party)').next.take('douse(party)');
    expect(left.trace.changed).toEqual(['- lit(yard)']);
  });
  it('is not offered where its condition finds two, and says which variable', () => {
    const both = Found.start.take('light(party)').next;
    expect(Found.ids(both)).not.toContain('douse(party)');
    expect(() => both.take('douse(party)')).toThrow('douse(party) is not offered here: ?p may be hall or yard; offered:');
    expect(() => Found.start.take('douse(party)')).toThrow('douse(party) is not offered here; offered:');
  });
  it('keeps what was found as it was begun, and is one act for one answer', () => {
    const act = Found.module.actions.find(a => a.id === 'take')!, { world } = Found.start;
    const own = ActFinds.of(world, act)!;
    expect(own.found).toEqual({ '?p': 'hall' });
    expect(ActFinds.of(world, act)).toBe(own);
    const moved = world.apply([{ kind: 'assert', call: { kind: 'call', name: 'at', args: ['lamp', 'yard'] } }]);
    expect([moved.test(act.requires), moved.test(own.requires)]).toEqual([true, false]);
    expect(ActFinds.bound(act, own.found!).success).toEqual(own.success);
  });
});
