import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A command carries its authored lineage into the history (OR-9742; the owner's architecture review of 24 December):
// who it bound, the incidents of a Situation it served (by what it writes, OR-9506) and resolved, and each declaration
// whose phase it moved, all by stable identities, so that one causal spine runs from the Kyr into the history. A yard
// with a dog to be quietened, a gate to be opened (the core) and the lane beyond.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Place lane "the lane" is room at 1, 0 outdoors.
  Company party "You" of 1 at yard.
  Relation quiet(entity). Relation open(entity). Entity dog: entity "the dog". Entity gate: entity "the gate".
  Action hush(actor: group) "Hush the dog" { Requires at(actor, yard) and not quiet(dog). On success { Assert quiet(dog). } }
  Action unlatch(actor: group) "Lift the latch" { Requires at(actor, yard) and not open(gate). On success { Assert open(gate). } }
  Action whistle(actor: group) "Whistle" { Requires at(actor, yard). Result "You whistle.". }
  Passage out "the gate" is passage between yard and lane opening when open(gate) "The gate is shut.".
  Situation leaving "Leaving the yard" at yard {
    Incident dog "the dog that barks at everyone" of dog resolved when quiet(dog).
    Core gate "the gate onto the lane" of gate resolved when open(gate).
    Turn "the latch lifts" when open(gate).
    Done when at(party, lane).
  }
  Goal false.`;
const last = (t: Tiny) => t.campaign.history.at(-1)!;

describe('a command\'s lineage', () => {
  it('names the incident it served and resolved, who it bound, and no phase where it moved none', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    await t.play('Hush the dog');
    const l = last(t).lineage!;
    expect(l.served?.map(s => s.incident)).toEqual(['dog']);
    expect(l.resolved?.map(s => s.incident)).toEqual(['dog']);
    expect(Object.values(l.bound ?? {})).toContain('party');
    expect(l.advanced).toBeUndefined();
  });
  it('names the phase it moved, from and to, by the authored ids', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    await t.play('Lift the latch');
    expect(last(t).lineage?.advanced?.map(a => [a.from, a.to])).toEqual([['gate', 'turned']]);
    expect(last(t).lineage?.resolved?.map(s => s.incident)).toEqual(['gate']);
    await t.play('To the lane');
    expect(last(t).lineage?.advanced?.map(a => [a.from, a.to])).toEqual([['turned', 'done']]);
    expect(last(t).lineage?.served).toBeUndefined();
  });
  it('serves nothing where the act writes nothing an incident reads', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    await t.play('Whistle');
    expect([last(t).lineage?.served, last(t).lineage?.resolved, last(t).lineage?.advanced])
      .toEqual([undefined, undefined, undefined]);
  });
  it('is kept with the history as values, its record named by its id', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    await t.play('Lift the latch');
    const kept = JSON.parse(JSON.stringify(last(t))) as ReturnType<typeof last>;
    expect(kept.lineage?.advanced?.[0]?.record).toMatch(/^situation:(\w+\/)?leaving$/);
  });
});
