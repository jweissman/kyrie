import { describe, expect, it } from 'bun:test';
import { Processes, type ProcessView, type ProcessWaits } from '../../src/process';
import { Tiny } from '../support/tiny';

// A campaign's processes read from the runtime's contract alone (OR-10374; DR-350), which is all this spec imports
// besides the tiny world it plays: what an aim or a situation is about, its phase, what it waits on and what brings
// that about, what is open in it and what has been done to it, on a world with no canon and no fight as on any.
// Every fact the contract gives is named here: one added or taken away fails to typecheck until it is said.
const facts: Record<keyof ProcessView, true> = { id: true, kind: true, phase: true, about: true, participants: true,
  places: true, words: true, target: true, waitsOn: true, advancesBy: true, advancedBy: true, steps: true,
  openIncidents: true, history: true };
const waits: Record<keyof ProcessWaits, true> = { calls: true, facts: true, searched: true, learned: true,
  reached: true, barred: true, teachers: true, coin: true, due: true };
const called = (p: ProcessView) => p.waitsOn.calls.map(c => `${c.name}(${c.args.join(', ')})`);
const offered = (t: Tiny, p: ProcessView) => t.campaign.offered().filter(a => p.advancedBy(a))
  .map(a => a.schema ?? a.id);

describe('the allotment\'s aim, its world\'s one process', () => {
  // The boundary's own fixture (test/small/boundary-allotment): pounds, a vote, no canon.
  const start = async () => Tiny.start(await Bun.file('test/fixtures/boundary/allotment.kyr').text(), { own: true,
    currency: 'pound', night: 'none', horizon: [],
    party: [{ name: 'Robin Ashe', raceId: 'human', classId: 'commoner', outfit: 'own' }] });
  it('is what it is about, waits on and is brought on by, and closes when the vote is taken', async () => {
    const t = await start(), [keep, ...rest] = Processes.held(t.campaign);
    expect(rest).toEqual([]);
    expect([keep!.id, keep!.kind, keep!.phase]).toEqual(['t__keep', 'undertaking', 'open']);
    expect([keep!.places, keep!.participants, keep!.target]).toEqual([['t__hut'], [],
      { actionAt: 't__hut', routeTo: 't__hut', source: 'authored' }]);
    expect(called(keep!)).toContain('t__motionDefeated(party)');
    expect([keep!.waitsOn.coin, keep!.waitsOn.due, keep!.openIncidents]).toEqual([false, undefined, []]);
    // The vote, and what wins votes for it, a rule away; the subs that let one vote are no fact it waits on.
    expect([...keep!.advancesBy].filter(a => a.startsWith('t__'))).toEqual(['t__petition_read', 't__chair_won',
      't__call_vote']);
    expect(offered(t, keep!)).toEqual([]);
    await t.play('To the plots', 'To the society\'s hut', 'Talk to Derek Hales', 'Pay Derek Hales your subs',
      'Take your leave');
    expect(offered(t, Processes.find(t.campaign, 't__keep')!)).toEqual(['t__call_vote']);
    await t.play('Ask the chair to put the motion to a vote');
    expect(Processes.held(t.campaign)).toEqual([]);
    expect(Processes.find(t.campaign, 't__keep')?.phase).toBe('closed');
    // A process is of the world it was read of, and stays as it was.
    expect(keep!.phase).toBe('open');
    expect(Object.keys(facts).every(f => f in keep!) && Object.keys(waits).length === 9).toBe(true);
  });
});

// A yard to be got out of: a dog to be quietened, its gate the core, and the lane beyond; the key to the gate hidden
// until the loose stone is seen; and a promise made to the keeper.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Place lane "the lane" is room at 1, 0 outdoors.
  Place shed "the shed" is room at 0, 1 indoors.
  Passage out "the gate" is passage between yard and lane opening when open(gate) "The gate is shut.".
  Passage lean "the shed door" is door between yard and shed.
  Company party "You" of 1 at yard.
  Person keeper "Nan" at yard { Role "the keeper of the yard". Ancestry human. Peaceable. Pronouns she. }
  Relation quiet(entity). Relation open(entity). Entity dog: entity "the dog". Entity gate: entity "the gate".
  Entity trick: fact "The latch lifts from the left.".
  Action hush(actor: group) "Hush the dog" { Requires at(actor, yard) and not quiet(dog). On success { Assert quiet(dog). } }
  Action unlatch(actor: group) "Lift the latch" { Requires at(actor, yard) and knows(actor, trick) and not open(gate).
    On success { Assert open(gate). } }
  Observe left at shed when true "The latch is drawn on the wall." teaches trick.
  Objective out when not open(gate) toward gate "Get {gate} open.".
  Situation leaving "Leaving the yard" at yard {
    Incident dog "the dog that barks at everyone" of dog resolved when quiet(dog).
    Core gate "the gate onto the lane" of gate resolved when open(gate).
    Turn "the latch lifts" when open(gate).
    Done when at(party, lane).
  }
  Goal false.`;
describe('a tiny yard\'s processes', () => {
  const open = (p: ProcessView) => p.openIncidents.map(i => [i.id, i.core, i.of]);
  it('are an aim, what it waits on a step away, and the situation it is part of, open and done with', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), aim = () => Processes.find(t.campaign, 't__out')!;
    const leaving = () => Processes.situations(t.campaign)[0]!, before = aim();
    expect([before.participants, before.places, before.target.subject]).toEqual([['t__gate'], [], 't__gate']);
    // The latch wants its trick known, which is seen in the shed.
    expect([before.waitsOn.facts, before.waitsOn.learned]).toEqual([['t__trick'], ['t__shed']]);
    expect([leaving().kind, leaving().phase, leaving().places]).toEqual(['situation', 'gate', ['t__yard']]);
    expect(open(before)).toEqual([['dog', false, ['t__dog']], ['gate', true, ['t__gate']]]);
    expect(open(leaving())).toEqual(open(before));
    expect(offered(t, leaving())).toEqual(['t__hush']);
    expect(before.history).toEqual([]);
    await t.play('Hush the dog', 'To the shed', 'To the yard');
    expect([aim().waitsOn.facts, aim().waitsOn.learned]).toEqual([[], []]);
    expect(offered(t, aim())).toEqual(['t__unlatch']);
    expect(open(aim())).toEqual([['gate', true, ['t__gate']]]);
    await t.play('Lift the latch', 'To the lane');
    expect([aim().phase, leaving().phase, open(leaving())]).toEqual(['closed', 'done', []]);
    // Its history is the record's own: what was served, resolved and moved, each by the command that did it.
    expect(leaving().history.map(h => [h.served, h.resolved, h.moved.map(m => `${m.from} -> ${m.to}`)])).toEqual([
      [['dog'], ['dog'], []], [['gate'], ['gate'], ['gate -> turned']], [[], [], ['turned -> done']]]);
    expect(aim().history).toEqual(leaving().history);
    // The one read before any of it still says what stood then.
    expect([before.history, open(before).length]).toEqual([[], 2]);
  });
});

// A deed that wants lore to be read, for one who has none, and the clerk who would read it aloud until asked.
const press = `Place hall "the hall" is room at 0, 0 indoors. Place store "the store" is room at 1, 0 indoors.
  Passage door "the store door" is door between hall and store.
  Company party "You" of 1 at hall.
  Person clerk "the clerk" at hall { Role "the hall's clerk". Ancestry human. Pronouns she. Peaceable. }
  Entity grant: fact "The road is the road's.".
  Thing deed "the deed" at store {
    State folded "A parchment.". State read "The grant.".
    Change read "Read the deed" from folded to read needing lore.
  }
  Observe learned at store of deed as reading when state(deed, read) "It is older than the hall." teaches grant.
  Topic reads with clerk "Ask the clerk to read the deed" when not knows(party, grant) once {
    Says "She reads it aloud.". On discuss { Assert knows(actor, grant). }
  }
  Objective find when not knows(party, grant) toward store "Find whose the road is.".
  Goal false.`;
describe('a fact seen only in what the company cannot read', () => {
  const on = { party: [{ name: 'Brann', raceId: 'dwarf' as const, classId: 'warrior' as const }],
    horizon: ['inhabitants', 'probing'] };
  const waits = async (kyr: string) => Processes.find((await Tiny.start(kyr, on)).campaign, 't__find')!.waitsOn;
  it('names who would teach it, and what bars it where no one would', async () => {
    const taught = await waits(press), alone = await waits(press.replace(/ {2}Topic reads[^]*?\n {2}\}\n/, ''));
    expect([taught.teachers, taught.barred]).toEqual([['t__clerk'], []]);
    expect([alone.teachers, alone.barred]).toEqual([[], [{ at: 't__store', thing: 't__deed', needs: ['lore'] }]]);
  });
});

// Work for hire at a mill, wanted neither tired nor by night, the miller by; and wood to be split at the house at any
// hour, once.
const work = `Place mill "the mill" is room at 0, 0 indoors. Place house "the house" is room at 1, 0 indoors.
  Passage door "the lane" is door between mill and house.
  Company party "You" of 1 at mill.
  Person miller "the miller" at mill { Role "the miller". Ancestry human. Peaceable. }
  Relation tired(group). Relation late(). Relation paid(group). Relation split(group).
  Action hire(actor: group) "Hire on" { Requires at(actor, mill) and at(miller, mill) and not tired(actor) and not late().
    On success { Assert paid(actor). } }
  Action chop(actor: group) "Split wood" { Requires at(actor, house) and not split(actor).
    On success { Assert paid(actor). Assert split(actor). } }
  Action nightfall(actor: group) "Wait for night" { Requires not late(). On success { Assert late(). } }
  Action wear(actor: group) "Tire yourself" { Requires not tired(actor). On success { Assert tired(actor). } }
  Objective earn when not paid(party) toward mill "Earn your living.".
  Goal false.`;
describe('the acts that would further an aim', () => {
  it('are each said with where it is done, whom it wants there, and what bars it now wherever it is done', async () => {
    const t = await Tiny.start(work, { horizon: [] });
    const steps = () => Processes.find(t.campaign, 't__earn')!.steps.map(s => [s.act, s.at, s.wants, s.bars]);
    expect(steps()).toEqual([['t__hire', 't__mill', ['t__miller'], []], ['t__chop', 't__house', [], []]]);
    await t.play('Tire yourself', 'Wait for night');
    // Barred by both; the wood's own guard against being split twice is no bar.
    expect(steps()).toEqual([['t__hire', 't__mill', ['t__miller'], ['t__tired', 't__late']],
      ['t__chop', 't__house', [], []]]);
  });
});
