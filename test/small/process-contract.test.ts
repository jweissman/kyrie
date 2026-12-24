import { describe, expect, it } from 'bun:test';
import { Acts, Keepers, Processes, type ProcessView, type ProcessWaits, WayFinds } from '../../src/process';
import { Tiny } from '../support/tiny';

// A campaign's processes read from the runtime's contract alone (OR-10374; DR-350), which is all this spec imports
// besides the tiny world it plays: what an aim or a situation is about, its phase, what it waits on and what brings
// that about, what is open in it and what has been done to it, on a world with no canon and no fight as on any.
// Every fact the contract gives is named here: one added or taken away fails to typecheck until it is said.
const facts: Record<keyof ProcessView, true> = { id: true, kind: true, phase: true, about: true, participants: true,
  places: true, words: true, target: true, waitsOn: true, advancesBy: true, advancedBy: true, steps: true,
  openings: true, openIncidents: true, history: true, mightBy: true, leads: true,
  repeats: true, placed: true, standing: true, parts: true, installation: true };
const waits: Record<keyof ProcessWaits, true> = { calls: true, facts: true, searched: true, learned: true,
  reached: true, barred: true, teachers: true, coin: true, due: true, opens: true, supply: true, fetched: true };
const called = (p: ProcessView) => p.waitsOn.calls.map(c => `${c.name}(${c.args.join(', ')})`);
const offered = (t: Tiny, p: ProcessView) => t.campaign.offered().filter(a => p.advancedBy(a))
  .map(a => a.schema ?? a.id);

describe('the allotment and its one process', () => {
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
    expect(Object.keys(facts).every(f => f in keep!) && Object.keys(waits).length === 12).toBe(true);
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

// A sexton who wants a shovel: one is on a shelf, and others are left at the ford, which no one has yet said. And a
// coil of rope hidden until the porter tells of it, who will not while a dog is up.
const spade = `Place cot "the cot" is room at 0, 0 indoors. Place ford "the ford" is room at 1, 0 outdoors.
  Place shop "the shop" is room at 0, 1 indoors.
  Passage lane "the lane" is path between cot and ford. Passage step "the step" is door between cot and shop.
  Company party "You" of 1 at cot.
  Person sexton "the sexton" at cot { Role "a sexton". Ancestry human. Peaceable. Wants shovel. }
  Person grocer "the grocer" at shop { Role "a grocer". Ancestry human. Peaceable. }
  Person porter "the porter" at cot { Role "a porter". Ancestry human. Peaceable. }
  Person dog "the dog" at cot { Role "a dog". Ancestry human. Peaceable. }
  Entity spare: item "a shovel".
  Entity coil: item "the coil of rope". Entity bank: fact "Shovels are left at the ford.".
  Entity nail: fact "The rope is on a nail.". Relation penned(group). Relation browsed(group).
  Initially Assert itemKind(spare, shovel). Initially Assert forSale(spare). Initially Assert soldBy(spare, grocer).
  Initially Assert at(spare, shop). Initially Assert leadsTo(bank, ford). Initially Assert itemKind(coil, rope).
  Initially Assert at(coil, shop). Initially Assert revealedBy(coil, nail).
  Action pen(actor: group) "Pen the dog" { Requires at(actor, cot) and not able(dog). On success { Assert penned(actor). } }
  Action quiz(actor: group) "Ask the porter" { Requires at(actor, cot) and penned(actor).
    On success { Assert toldBy(actor, porter, nail). Assert knows(actor, nail). } }
  Action browse(actor: group) "Look along the shelves" { Requires at(actor, shop).
    On success { Assert browsed(actor). } }
  Objective dig when not keeps(sexton, spare) toward ford "Find the sexton a shovel.".
  Goal false.`;
describe('what would further an aim, had elsewhere', () => {
  it('is the kind wanted, who sells it, the fact that leads to it, and the acts it might come by', async () => {
    const t = await Tiny.start(spade, { horizon: ['probing', 'inhabitants', 'belongings'] });
    const dig = Processes.find(t.campaign, 't__dig')!, { supply } = dig.waitsOn;
    expect([[...supply.kinds], supply.grown, supply.sold]).toEqual([['shovel'], [],
      [{ thing: 't__spare', by: 't__grocer' }]]);
    expect(dig.leads).toEqual(['t__bank']);
    // An act that gives a thing to be kept might, of whomever; penning a dog could not.
    expect([dig.mightBy.has('give'), dig.mightBy.has('t__pen')]).toEqual([true, false]);
  });
  it('is a thing hidden until it is told of, by whom, and what the telling waits on', async () => {
    const t = await Tiny.start(spade, { horizon: ['probing', 'inhabitants', 'belongings'] }), { campaign: c } = t;
    const [find, ...rest] = WayFinds.of(c, 'party', ['rope']), ask = Acts.tellings(c.module).get('t__nail')!;
    expect(rest).toEqual([]);
    expect(find).toEqual({ item: 't__coil', at: 't__cot', teller: 't__porter', telling: 't__quiz', fact: 't__nail' });
    expect([Acts.waiting(c, ask), Acts.before(c, ask)]).toEqual(['t__dog', ['t__quiz', 't__pen']]);
    expect(Acts.teaching(c.module)).toContain('t__quiz');
    // What could be done somewhere, were the company there: nothing is changed by asking.
    const could = (place: string) => Acts.at(c, place, new Set(['t__pen', 't__browse'])).map(a => a.schema ?? a.id);
    expect([could('t__cot'), could('t__shop')]).toEqual([[], ['t__browse']]);
    expect(c.world.one('at', 'party')).toBe('t__cot');
  });
});

// A year's apprenticeship: so many days' work, two things to be learnt, and a flag to be shown in the yard by day.
const term = `Place loft "the loft" is room at 0, 0 indoors. Place yard "the yard" is room at 1, 0 outdoors.
  Passage steps "the steps" is door between loft and yard.
  Company party "You" of 1 at loft.
  Relation shown(). Relation murk(). Measure days(group).
  Entity trade: milestone "the trade learnt". Entity knots: milestone "knots". Entity splices: milestone "splices".
  Initially Set days(party) to 0. Initially Assert achieved(knots). Initially Assert murk().
  Rule learnt when achieved(knots) and achieved(splices) { Assert achieved(trade). }
  Rule flown when at(party, ?p) and lookout(?p) and not murk() { Assert shown(). }
  Relation lookout(place). Initially Assert lookout(yard).
  Action toil(actor: group) "Work a day" { Requires at(actor, loft). On success { Increase days(actor) by 1. } }
  Action clear(actor: group) "Wait for the murk to lift" { Requires murk(). On success { Retract murk(). } }
  Objective serve when days(party) < 3 toward loft "Serve your days.".
  Objective learn when not achieved(trade) toward loft "Learn the trade.".
  Objective show when not shown() toward yard "Show the flag.".
  Goal false.`;
describe('what an aim is made of, counts, and comes true by', () => {
  it('is its milestones, the act it wants done again, and the place to be stood in', async () => {
    const t = await Tiny.start(term, { horizon: [] }), aim = (id: string) => Processes.find(t.campaign, `t__${id}`)!;
    expect(aim('learn').parts).toEqual([{ id: 't__knots', done: true }, { id: 't__splices', done: false }]);
    expect([aim('serve').parts, aim('serve').repeats('t__toil'), aim('learn').repeats('t__toil')])
      .toEqual([[], true, false]);
    const stood = () => ['t__loft', 't__yard'].map(p => aim('show').standing(p));
    expect([aim('show').placed, aim('serve').placed, stood()]).toEqual([true, false, [false, false]]);
    await t.play('Wait for the murk to lift');
    expect(stood()).toEqual([false, true]);
    expect(t.campaign.world.one('at', 'party')).toBe('t__loft');
  });
});

// Who keeps a room, and what answers them (Keepers; OR-10487): a conger that warns the company off a well, a rite that
// lays it for whoever has read the rite, and a hand on the bank who warns no one.
const well = `Place bank "the bank" is room at 0, 0 outdoors. Place well "the well" is room at 0, 1.
  Passage rungs "the rungs" is stair between bank and well.
  Company party "You" of 1 at bank.
  Person hand "Nan" at bank { Role "a hand". Ancestry human. Peaceable. Pronouns she. }
  Person conger "the conger" at well { Role "a sea-eel". Species eel. Numbers 1. Level 5. Temperament territorial.
    Lair well. Warns "A grey back rolls past the chain.". }
  Relation laid(entity). Entity rite: fact "The conger is laid by salt.".
  Action read(actor: group) "Read the board" { Requires at(actor, bank). On success { Assert knows(actor, rite). } }
  Action salt(actor: group) "Salt the well" { Requires at(actor, well) and knows(actor, rite).
    On success { Assert laid(conger). } }
  Goal false.`;
describe('a room\'s keeper', () => {
  it('is whoever warns the company off it, answered once the company knows what the act that answers them asks',
    async () => {
      const t = await Tiny.start(well, { horizon: ['inhabitants'] }), c = t.campaign;
      expect([Keepers.at(c, 't__well'), Keepers.bands(c, 't__well')]).toEqual([['t__conger'], ['t__conger']]);
      expect([Keepers.at(c, 't__bank'), Keepers.bands(c, 't__bank')]).toEqual([[], []]);
      expect([Keepers.answered(c, 't__conger'), Keepers.answered(c, 't__hand')]).toEqual([false, false]);
      await t.play('Read the board');
      expect([Keepers.answered(c, 't__conger'), Keepers.answered(c, 't__hand')]).toEqual([true, false]);
    });
});

// An aim met by someone's coming along (OR-10931): a house's heir, sent to the inn to hire a crew, was told there that
// nothing would further it, beside a traveller who would have come for the asking.
describe('an aim that waits on a companion', () => {
  it('is furthered by asking one along who is not yet willing, and then by taking them on', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room at 0, 0 outdoors.
      Person thea "Thea" at yard { Role "a traveller". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
      Initially Set hire(thea) to 0.
      Topic brings with thea "Ask {thea} whether she would come along" when true once {
        Says "'I would,' says Thea.". On discuss { Assert willing(thea, actor). } }
      Company party "You" of 1 at yard.
      Objective crew when not travelsWith(?r, party) "Hire a crew.". Goal false.`);
    const crew = Processes.find(t.campaign, 't__crew')!;
    expect([...crew.advancesBy]).toEqual(expect.arrayContaining(['t__brings', 'recruit']));
    expect(offered(t, crew)).toEqual(['t__brings']);
    await t.play('Talk to Thea', 'Ask Thea whether she would come along');
    expect(offered(t, Processes.find(t.campaign, 't__crew')!)).toEqual(['recruit']);
  });
});
