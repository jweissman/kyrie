import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { ToldContract } from '../support/told-contract';
import { ToldWitness } from '../../src/record/told-witness';
import { Played } from '../support/played';
import { Travel } from '../../src/session/travel';
import { Narrator } from '../../src/presentation/narrator';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { ToldLines } from '../../src/presentation/told-lines';
import { Advancement } from '../../src/rules/advancement';
import type { ActConsequence } from '../../src/record/act-consequence';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import type { CreatureStore } from '../../src/creature-store';
import type { Creature } from '../../src/creature';

// A consequence covered names what tells it (ToldWitness), and the command's result checks it as it closes
// (CommandResult.close): one the result does not hold is the engine's to tell, so that a false cover is a telling and
// never a silence (ten blind cold plays, 28 December: a change nobody tells, a quarter of what they found, while the
// told contract read none). One tiny world for each class they met: a ration eaten, weariness and wounds slept off, a
// level reached, a torch burnt out or put out, coin paid, a thing bought, a companion gone.
const party = [{ name: 'Tam', raceId: 'human', classId: 'warrior' }];
const store = (c: Campaign) => (c as unknown as { creatures: CreatureStore }).creatures;
const amend = (t: Tiny, change: (c: Creature) => void) => {
  const c = t.campaign, lease = store(c).acquire([c.readout.partyIds[0]!]);
  try { change(lease.creatures[0]!); lease.commit(lease.creatures); } finally { lease.release(); }
  c.refreshProjection(); t.look();
};
const set = (t: Tiny, name: string, value: number, ...args: string[]) => {
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call(name, ...args),
    value: ModuleWriter.number(value) }]));
};
// The act played under the contract, its breaches none; what the flow said of it, and its consequences.
const played = async (t: Tiny, command: string) => {
  const walk = new ToldWalk(t.journey);
  await walk.turn(() => t.perform(command), command);
  expect(walk.breaches).toEqual([]);
  const event = t.campaign.history.at(-1)!;
  return { event, flow: ToldLines.said(t.leaf.exchange?.lines ?? []).map(l => l.text), of: event.consequences ?? [] };
};
const handled = (of: readonly ActConsequence[]) => of.map(c => `${c.kind} ${c.handled}`);

describe('a rest', () => {
  const shrine = `
    Place shrine "the shrine" is room outdoors.
    Initially Assert restful(shrine).
    Company party "You" of 1 at shrine.
    Initially Set quantity(party, rations) to 1.
    Goal false.`;
  it('tells the ration eaten, the wounds mended, the weariness gone and the level reached, each once', async () => {
    const t = await Tiny.start(shrine, { horizon: ['care', 'needs', 'belongings'], party });
    amend(t, c => { c.state.hp = 3; c.state.experience = Advancement.threshold(2); });
    set(t, 'lastSlept', t.world.number(ModuleWriter.call('watch', 'clock')) - 200, 'party');
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('wait'))!.id);
    expect(t.world.test(ModuleWriter.call('weary', 'party'))).toBe(true);
    set(t, 'nextMeal', t.world.number(ModuleWriter.call('watch', 'clock')) + 6, 'party');
    const { flow, of } = await played(t, t.campaign.offered().find(o => o.id.startsWith('rest('))!.id);
    expect(handled(of)).toEqual(expect.arrayContaining(['spent told', 'level told', 'health covered', 'condition told']));
    const once = (r: RegExp) => expect(flow.filter(l => r.test(l)), String(r)).toHaveLength(1);
    once(/^You eat a ration \(none left\)\.$/); once(/no longer weary/);
    once(/^You reach level 2: [a-z\d ]+ more hit points?, \d+ in all\.$/);
    once(/^You recover .*HP/);
  }, 20000);
});

const cellar = `
  Place cellar "the cellar" is room.
  Company party "You" of 1 at cellar.
  Initially Assert unlit(cellar).
  Goal false.`;
describe('a light', () => {
  const start = async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'], party });
    const { of, flow } = await played(t, 'light_item(t__party_1__torch)');
    // Lit: the act's words, which name the torch, are its telling.
    expect(of.filter(c => c.kind === 'condition').map(c => [c.condition, c.gained, c.handled]))
      .toEqual([['torchlit', true, 'covered']]);
    expect(flow.filter(l => /light a torch/.test(l))).toHaveLength(1);
    return t;
  };
  it('burnt out is told by its end, which it names as its witness', async () => {
    const t = await start();
    const out: string[] = [], by: string[] = [];
    for (let n = 0; n < 3 && !out.length; n++) {
      const { flow, of } = await played(t, 'wait_hour');
      out.push(...flow.filter(l => /torch gutters out/.test(l)));
      by.push(...of.flatMap(c => c.kind === 'condition' && c.handled === 'covered' ? [c.witness] : []));
    }
    expect([out, by]).toEqual([['Your torch gutters out.'], ['fight:expire:t__party_1:torchlit']]);
  }, 20000);
  it('put out by another lit in its place is told by the engine, never as burnt down', async () => {
    const { flow } = await played(await start(), 'light_item(t__party_1__candle)');
    expect(flow.filter(l => /torch/.test(l))).toEqual(['Your torch is put out.']);
  }, 20000);
  it('put out by hand is told by the act alone', async () => {
    const { of, flow } = await played(await start(), 'douse_light(t__member_party_1)');
    expect(of.filter(c => c.kind === 'condition')).toMatchObject([{ gained: false, handled: 'covered',
      witness: 'act:douse_light' }]);
    expect(flow.filter(l => /puts? the light out|is put out|gutters/.test(l))).toHaveLength(1);
  }, 20000);
});

// A power's gift that ran out as the fight ended was told by no line (s0's prince's mage: Wenna Hale's wisdom, the
// quality gate's told walk, 28 December): the fight's page closes at its end, and only a lasting condition's lapse was
// told after it. One lost within the fight is the fight's page's.
describe('what a companion loses once a fight is over', () => {
  it('is told after it, and what is lost in it is not told again', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'], party }), who = t.campaign.readout.partyIds[0]!;
    const gone = { type: 'expire', turn: 2, actor: who, target: who, detail: 'wisdom' };
    const end = { type: 'end', turn: 3, outcome: 'fighters', reason: 'elimination', beaten: [] };
    const lost = { kind: 'condition', who, name: 'Tam', condition: 'wisdom', gained: false, handled: 'covered',
      witness: `fight:expire:${who}:wisdom` };
    const told = (combat: unknown[], consequences: unknown[] = [lost]) => ActionFeedbackView.lapses(t.campaign,
      { action: 'attack', elapsed: 1, changes: [], result: 'success', combat, consequences } as unknown as CampaignEvent);
    expect(told([end, gone])).toEqual(['The wisdom that came to you wears off, and leaves you as before.']);
    expect(told([gone, end])).toEqual([]);
    expect(told([end, gone], [])).toEqual([]);
  }, 20000);
});

const market = `
  Place green "the green" is room outdoors.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10.
  Relation friend(group). Relation rung(). Relation knell().
  Person falkor "Falkor" at green { Role "a herbalist". Peaceable. Pronouns he. Sells herbs for 1 coin from 2. }
  Person ama "Ama" at green { Role "a carter". Peaceable. Pronouns she. }
  Person bryn "Bryn" at green { Role "a drover". Peaceable. Pronouns he. }
  Initially Assert travelsWith(ama, party). Initially Assert travelsWith(bryn, party).
  Topic toll with falkor "Pay Falkor what you owe" when true once {
    Says "'Square,' says Falkor.". On discuss { Decrease quantity(actor, gold) by 3. }
  }
  Action ring(actor: group, site: place) "Ring the bell" {
    Requires at(actor, site) and not rung(). On success { Assert rung(). } Result "The bell rings.". }
  Rule home when rung() and travelsWith(ama, party) heard at green
    says "Ama hears the bell, and goes home." { Retract travelsWith(ama, party). }
  Rule strays when rung() and travelsWith(bryn, party) { Retract travelsWith(bryn, party). }
  Goal false.`;
describe('coin, a purchase and a parting', () => {
  const start = () => Tiny.start(market.replace(/Rule home when (.*) heard at green/, 'Rule home heard at green when $1'),
    { horizon: ['belongings', 'services'], party });
  it('tells the coin paid by a line that carries it, the log\'s', async () => {
    const t = await start();
    if (!t.campaign.offered().some(o => o.id.startsWith('t__toll'))) {
      await t.perform(t.campaign.offered().find(o => o.id.startsWith('talk_to(party,t__falkor'))!.id);
    }
    const { of } = await played(t, t.campaign.offered().find(o => o.id.startsWith('t__toll'))!.id);
    expect(of).toMatchObject([{ kind: 'spent', of: 'gold', quantity: 3, left: 7, handled: 'told' }]);
    expect(t.leaf.exchange?.lines.filter(l => l.consequences).map(l => [l.text, l.update]))
      .toEqual([['You give up 3 coin (7 left).', true]]);
  }, 20000);
  it('tells a thing bought by the act\'s words that name it, once', async () => {
    const t = await start(), buy = t.campaign.offered().find(o => /^buy_item\(/.test(o.id))!.id;
    const { of, flow } = await played(t, buy);
    expect(of.find(c => c.kind === 'acquired' && 'item' in c)).toMatchObject({ handled: 'covered',
      witness: 'act:buy_item' });
    expect(flow.filter(l => /herbs/i.test(l))).toHaveLength(1);
  }, 20000);
  // Two gone in one act, the words of one: the rule that sent Ama is Ama's witness and never Bryn's.
  it('leaves one gone to the rule that sent her, heard, and tells one gone without a word', async () => {
    const t = await start(), { of, flow } = await played(t, t.campaign.offered().find(o => /^t__ring/.test(o.id))!.id);
    expect(of.flatMap(c => c.kind === 'parted' ? [[c.who, c.handled === 'covered' && ToldWitness.source(c.witness)]]
      : [])).toEqual([['t__ama', 'rule:t__home'], ['t__bryn', false]]);
    expect(flow.filter(l => /Ama|Bryn/.test(l))).toEqual(['Ama hears the bell, and goes home.', 'Bryn leaves you.']);
  }, 20000);
});

describe('a cover the result does not hold', () => {
  const covers: ActConsequence[] = [{ kind: 'parted', who: 'ama', name: 'Ama', handled: 'covered',
    witness: 'rule:home@green' }];
  const part = { action: 'wait(party)', result: 'success', elapsed: 1, changes: [], combat: [], consequences: covers,
    perceptions: [{ id: 'home@green', kind: 'event', text: 'Ama goes home.' }] } as unknown as CampaignEvent;
  it('is the engine\'s to tell: the words never perceived, or held back as told lately', () => {
    const told = (p: CampaignEvent) => ToldWitness.settled(p).consequences;
    expect(told(part)).toEqual(covers);
    const engine: ActConsequence[] = [{ kind: 'parted', who: 'ama', name: 'Ama', handled: 'told' }];
    expect(told({ ...part, unsaid: ['home@green'] })).toEqual(engine);
    expect(told({ ...part, perceptions: [] })).toEqual(engine);
    // And what the parts before it came to, told with it.
    expect(ToldWitness.settled({ ...part, consequences: [], perceptions: [], prelude: { action: 'go(party)',
      consequences: covers } }).prelude?.consequences).toEqual(engine);
  });
  it('is a breach of the contract, as is a change nothing typed', async () => {
    const t = await Tiny.start(market.replace(/Rule home [^}]*}/, ''), { horizon: ['belongings', 'services'], party });
    const c = t.campaign, untold = (event: CampaignEvent) => ToldContract.untold(c, event, { lines: [], observed: [],
      noted: new Set() }).map(b => b.change);
    expect(untold({ ...part, perceptions: [] })).toEqual(['parted ama: covered by rule:home@green, not in the result']);
    expect(untold(part)).toEqual(['parted ama: covered by rule:home@green, not drawn']);
    const me = c.readout.partyIds[0]!, bare = { ...part, consequences: [], perceptions: [] };
    expect(untold({ ...bare, changes: ['- quantity(party, rations) = 2', '+ quantity(party, rations) = 1',
      `- creatureCondition(${me}, torchlit)`, `+ creatureLevel(${me}) = 2`, '+ hungry(party)'] }))
      .toEqual(['- quantity(party, rations) = 2', '+ quantity(party, rations) = 1', `- creatureCondition(${me}, torchlit)`,
        `+ creatureLevel(${me}) = 2`, '+ hungry(party)'].map(l => `${l}: unclassified, no consequence of the command`));
  });
});

// A journey is told by its last leg (the terminal's, the runner's), with what its legs before brought: a ration eaten
// on the first of two had been nowhere in it.
describe('a good given up', () => {
  // The row says what an act costs in coin and nothing of the rest: a pot of honey held out to a bear was gone with no
  // word of it but the log's (the watched reading of 25 December; OR-11661).
  it('is told in the flow, by its name and what is left', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Entity barley: good "sack of barley".
      Company party "You" of 1 at yard.
      Initially Set quantity(party, barley) to 1.
      Action feed(actor: group) "Fill the horses' manger" {
        Requires company(actor) and quantity(actor, barley) >= 1.
        On success { Decrease quantity(actor, barley) by 1. }
        Result "Their heads go down to it.".
      }
      Goal false.`, { horizon: ['needs'], party });
    const fed = await played(t, 't__feed(party)');
    expect(fed.flow).toEqual(['Their heads go down to it.', 'You give up a sack of barley (none left).']);
  }, 20000);
});

describe('food given away', () => {
  it('is given up and never said to be eaten, but when the company has eaten', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Company party "You" of 1 at yard.
      Initially Set quantity(party, rations) to 3.
      Action feed(actor: group) "Throw the dogs a day's food" {
        Requires company(actor) and quantity(actor, rations) >= 1.
        Time 2 minutes.
        On success { Decrease quantity(actor, rations) by 1. }
        Result "You throw it well up the bank.".
      }
      Goal false.`, { horizon: ['needs'], party });
    set(t, 'nextMeal', t.world.number(ModuleWriter.call('watch', 'clock')) + 100, 'party');
    const thrown = await played(t, 't__feed(party)');
    expect(thrown.event.consequences).toMatchObject([{ kind: 'spent', of: 'rations', left: 2 }]);
    expect(thrown.flow).toContain('You give up a ration (2 left).');
    expect(thrown.flow.some(l => /You eat/.test(l))).toBe(false);
  }, 20000);
});

describe('a journey', () => {
  it('tells what a leg before its last did to the company, whatever the room', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place lane "the lane" is room outdoors.
      Place mill "the mill" is room outdoors.
      Passage gate "the gate" is path between yard and lane taking 1 hour.
      Passage track "the track" is path between lane and mill taking 1 hour.
      Company party "You" of 1 at yard.
      Initially Set quantity(party, rations) to 2.
      Goal false.`, { horizon: ['needs'], party, unread: true });
    await t.play('the lane', 'the mill', 'the lane', 'the yard');
    set(t, 'nextMeal', t.world.number(ModuleWriter.call('watch', 'clock')) + 2, 'party');
    const perform = (command: string) => Played.leg(t.session, command);
    const done = await Travel.go({ campaign: t.campaign, perform }, 't__mill');
    expect(done.legs).toHaveLength(2);
    const way = Travel.way(done);
    expect(way).toMatchObject([{ text: 'You eat a ration (1 left).', kept: true, consequences: [{ of: 'rations' }] }]);
    const feedback = { attempt: '', result: '', resources: [], time: '', immediate: [], discoveries: [],
      observations: [], available: [], unavailable: [], events: [], way };
    const leaf = Narrator.leaf(t.campaign, t.look().screen, { event: done.legs.at(-1)!.event, feedback, moved: true });
    expect(leaf.exchange?.lines.map(l => [l.text, l.kind])).toEqual([['You eat a ration (1 left).', 'change']]);
  }, 20000);
});
