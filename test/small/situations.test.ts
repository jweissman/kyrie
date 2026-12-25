import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Situations } from 'kyr-lang';
import { WhyProcess } from '../../src/cli/why-process';
import { Processes } from '../../src/process';

// A Situation of Incidents (BRIEF §6; AU-55, OR-196): what a bounded scene is, said over the facts its declarations
// keep, lowered to a record and no rule, so that play is as it was; its phase is the first that holds (done, turned,
// each incident open, the core first, before); and the lint holds it to a turn, a core, and incidents the play can
// resolve. A yard with a gate to be opened (the core), a dog to be quietened, and done in the lane.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Place lane "the lane" is room at 1, 0 outdoors.
  Company party "You" of 1 at yard.
  Relation quiet(entity). Relation open(entity). Entity dog: entity "the dog". Entity gate: entity "the gate".
  Action hush(actor: group) "Hush the dog" { Requires at(actor, yard) and not quiet(dog). On success { Assert quiet(dog). } }
  Action unlatch(actor: group) "Lift the latch" { Requires at(actor, yard) and not open(gate). On success { Assert open(gate). } }
  Passage out "the gate" is passage between yard and lane opening when open(gate) "The gate is shut.".
  Situation leaving "Leaving the yard" at yard {
    Incident dog "the dog that barks at everyone" of dog resolved when quiet(dog).
    Core gate "the gate onto the lane" of gate resolved when open(gate).
    Turn "the latch lifts" when open(gate).
    Done when at(party, lane).
  }`;
const phase = (t: Tiny) => WhyProcess.phase(t.journey, (t.campaign.module.semantic ?? [])
  .find(r => r.kind === 'situation')!)?.id;
describe('a Situation of Incidents', () => {
  it('is a record of its incidents, its turn and its end, and no rule the runtime runs', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    const r = t.campaign.module.semantic!.find(x => x.kind === 'situation')!;
    expect([r.name, r.words, r.phases.map(p => p.id)]).toEqual(['leaving', 'Leaving the yard',
      ['done', 'turned', 'gate', 'dog', 'before']]);
    expect(r.lowered.rules).toEqual([]);
    expect(r.participants.map(p => p.role)).toEqual(['at', 'in dog', 'in gate']);
    expect(Situations.lint(t.campaign.module)).toEqual([]);
  });
  it('is in the phase its facts say: the core open, then turned, then done', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    expect(phase(t)).toBe('gate');
    await t.play('Hush the dog');
    expect(phase(t)).toBe('gate');
    await t.play('Lift the latch');
    expect(phase(t)).toBe('turned');
    await t.play('To the lane');
    expect(phase(t)).toBe('done');
  });
  it('is held by the lint to a turn, a core, and incidents that something can resolve', async () => {
    const bare = yard.replace('    Turn "the latch lifts" when open(gate).\n', '').replace('Core gate', 'Incident gate')
      .replace('resolved when quiet(dog)', 'resolved when asleep(dog)').replace('Relation quiet(entity).',
        'Relation quiet(entity). Relation asleep(entity).');
    const t = await Tiny.start(bare, { horizon: [] });
    expect(Situations.lint(t.campaign.module)).toEqual(['Situation leaving has no Turn: say where something significant'
      + ' changes.', 'Situation leaving has no Core: say what must be resolved before it is done.',
    'Situation leaving\'s incident leaving_dog can never be resolved: nothing makes asleep hold.']);
  });
  // One incident after another (OR-9506; the architecture review of 24 December, item 6): said where it is declared,
  // never in the acts' own conditions. The gate is after the dog: its phase opens only once the dog is quiet, so the
  // phase now is the dog's; the act that serves the gate (it writes what resolves it) waits on the dog as if it had
  // said so, and is named in the gate's phase, as the hush is in the dog's; the order said by the tools.
  it('opens an incident after another only once that one is resolved, and its acts wait on it unsaid', async () => {
    const t = await Tiny.start(yard.replace('Core gate "the gate onto the lane" of gate resolved',
      'Core gate "the gate onto the lane" of gate after dog resolved'), { horizon: [] });
    const r = t.campaign.module.semantic!.find(x => x.kind === 'situation')!;
    expect(r.phases.filter(p => p.after || p.serves).map(p => [p.id, p.after ?? [], p.serves ?? []]))
      .toEqual([['gate', ['dog'], ['unlatch']], ['dog', [], ['hush']]]);
    expect(phase(t)).toBe('dog');
    expect(t.journey.offers('Lift the latch')).toBe(false);
    await t.play('Hush the dog');
    expect([phase(t), t.journey.offers('Lift the latch')]).toEqual(['gate', true]);
    expect(Situations.lint(t.campaign.module)).toEqual([]);
    const said = WhyProcess.report(t.journey, r, []).join('\n');
    expect(said).toContain('  gate waits on dog');
    expect(said).toContain('  gate served by unlatch');
  });
  // By the way it changes it (OR-11256): the gate slammed shut undoes the gate, and waits on nothing; the gate kicked
  // open waits on the dog, whom the kick wakes; and so does a bone thrown over it, which quietens a hungry dog alone.
  it('knows an act that serves an incident from one that undoes it, and what may be from what is', async () => {
    const t = await Tiny.start(yard.replace('of gate resolved', 'of gate after dog resolved')
      .replace('  Passage out', `  Relation hungry(entity).
  Action slam(actor: group) "Slam it" { Requires at(actor, yard). On success { Retract open(gate). } }
  Action kick(actor: group) "Kick it open" { Requires at(actor, yard).
    On success { Assert open(gate). Retract quiet(dog). } }
  Action bone(actor: group) "Lift it, a bone thrown" { Requires at(actor, yard).
    On success { Assert open(gate). If hungry(dog), Assert quiet(dog). } }
  Action soothe(actor: group) "Lift it, and scratch her ears" { Requires at(actor, yard).
    On success { Assert open(gate). Assert quiet(dog). } }
  Passage out`), { horizon: [] });
    const phases = t.campaign.module.semantic!.find(x => x.kind === 'situation')!.phases;
    expect(phases.filter(p => p.serves).map(p => [p.id, p.serves])).toEqual([
      ['gate', ['unlatch', 'kick', 'bone', 'soothe']], ['dog', ['hush', 'bone', 'soothe']]]);
    const offers = () => ['Slam it', 'Kick it open', 'Lift it, a bone thrown', 'Lift it, and scratch her ears']
      .map(x => t.journey.offers(x));
    expect(offers()).toEqual([true, false, false, true]);
    await t.play('Hush the dog');
    expect(offers()).toEqual([true, true, true, true]);
  });
  it('refuses an order that cannot be met, and says where a wait has no act to hold', async () => {
    const after = (from: string, to: string) => yard.replace(`${from} resolved`, `${from} after ${to} resolved`);
    const refused = async (text: string) => Tiny.start(text, { horizon: [] }).then(() => 'made', (e: Error) => e.message);
    expect(await refused(after('of gate', 'cat'))).toMatch(/incident gate waits on cat, which is no incident of it/);
    expect(await refused(after('of gate', 'gate'))).toMatch(/incident gate waits on itself/);
    expect(await refused(after('of gate', 'dog').replace('of dog resolved', 'of dog after gate resolved')))
      .toMatch(/incidents wait on each other, and none can open: (gate after dog after gate|dog after gate after dog)/);
    // The dog after the gate, and nothing the player does writes what quietens it: its order is its phase's alone.
    const unserved = yard.replace('of dog resolved when quiet(dog)', 'of dog after gate resolved when quiet(dog)')
      .replace('On success { Assert quiet(dog). }', 'On success { }');
    const t = await Tiny.start(unserved, { horizon: [] });
    expect(Situations.lint(t.campaign.module)).toContain('Situation leaving\'s incident dog waits on gate, but no act '
      + 'serves it: none writes what resolves it, so no act waits.');
  });
});

// Done with its core unresolved, a situation is left, and says what stands (OR-10480): an aim like any other, held
// while that is so, with the situation's own identity and history. A man at a mill to be put out of it, and a way out
// past him.
const mill = `Place yard "the yard" is room at 0, 0 outdoors. Place road "the road" is room at 1, 0 outdoors.
  Company party "You" of 1 at yard. Relation out(entity). Relation slipped(group). Entity man: entity "the captain".
  Passage gate "the ford road" is passage between yard and road.
  Action oust(actor: group) "Put him out" { Requires at(actor, yard) and not out(man). On success { Assert out(man). } }
  Rule away when at(party, road) and not slipped(party) { Assert slipped(party). }
  Situation held "The mill" at yard {
    Core captain "the captain in the yard" of man resolved when out(man).
    Turn "he is gone" when out(man).
    Done when slipped(party) or out(man).
    Left "The captain still holds the mill." toward man.
  }`;
describe('a Situation left', () => {
  const aims = (t: Tiny) => Processes.held(t.campaign).map(p => [p.id, p.kind, p.phase, p.target.subject]);
  it('is no aim while it is open, is one once it is done with its core unresolved, and is met by resolving it', async () => {
    const t = await Tiny.start(mill, { horizon: [] });
    expect([phase(t), aims(t)]).toEqual(['captain', []]);
    await t.play('To the road');
    expect([phase(t), aims(t)]).toEqual(['left', [['t__held_left', 'situation', 'left', 't__man']]]);
    await t.play('To the yard');
    expect(t.campaign.offered().filter(a => Processes.held(t.campaign)[0]!.advancedBy(a)).map(a => a.schema ?? a.id))
      .toEqual(['t__oust']);
    await t.play('Put him out');
    expect([phase(t), aims(t)]).toEqual(['done', []]);
    // Its history is the situation's, from what was done in it before it was left to what ended it.
    expect(Processes.find(t.campaign, 't__held_left')!.history.flatMap(h => h.moved.map(m => `${m.from} -> ${m.to}`)))
      .toEqual(['captain -> left', 'left -> done']);
  });
  it('is refused where it has no core to leave', async () => {
    await expect(Tiny.start(mill.replace('Core captain', 'Incident captain'), { horizon: [] })).rejects.toThrow('no Core');
  });
});
