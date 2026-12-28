import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ActConsequences } from '../../src/campaign/act-consequences';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import type { CampaignEvent } from '../../src/record/command-event';

// Whoever joins the company, and a spell or art learned, typed from the act's committed change and said once (OR-8131).
// A recruit's joining had written travelsWith and no memberOf, so no consequence said it (OR-8574: Dai in the adit,
// the taproom's traveller); a learned spell had been assumed told by a "learns" line the act did not have (OR-8575).
const lines = (t: Tiny) => t.leaf.exchange?.lines.map(l => l.text) ?? [];
const act = async (t: Tiny, does: string) => t.perform(t.campaign.offered().find(o => o.id.startsWith(does))!.id);
const inn = `
  Place taproom "the taproom" is room.
  Company party "You" of 1 at taproom.
  Person cyril "Cyril" at taproom { Role "a scholar for hire". Ancestry human. Calling cleric. Peaceable. Pronouns she. }
  Initially Assert willing(cyril, party). Initially Set hire(cyril) to 0.
  Person ama "Ama" at taproom { Role "a carter". Peaceable. }
  Topic come with ama "Ask Ama to come along" when true once {
    Says "'Lead on,' says Ama, and shoulders her pack.". On discuss { Assert travelsWith(ama, actor). Retract at(ama, taproom). }
  }
  Goal false.`;
describe('whoever joins the company, told once (OR-8574)', () => {
  it('types a recruit\'s joining from its write, and the engine says it after their own words', async () => {
    const t = await act(await Tiny.start(inn, { horizon: [] }), 'recruit');
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'joined', who: 't__cyril', name: 'Cyril',
      handled: 'told' }]);
    expect(lines(t).at(-1)).toBe('Cyril joins you.');
    expect(lines(t).filter(l => /joins you/.test(l))).toHaveLength(1);
  });
  it('leaves a joining or a parting to the act\'s own words where it has them', async () => {
    const t = await act(await act(await act(await Tiny.start(inn, { horizon: [] }), 'recruit'), 'hold_here'), 'call_on');
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'joined', who: 't__cyril', name: 'Cyril',
      handled: 'covered', witness: 'act:call_on' }]);
    expect(lines(t)[0]).toBe('Cyril takes up a place beside you again.');
    expect(lines(t).filter(l => /joins you/.test(l))).toEqual([]);
  });
  // "Talk to Averne Crane" had stood open after she joined on "Take your leave" alone (two readers, 28 December).
  it('closes the talk it was asked in, there being no leave to take of one who comes along', async () => {
    let t = await act(await Tiny.start(inn, { horizon: [] }), 'talk_to(party,t__cyril');
    expect(t.session.focus.kind).toBe('talk');
    t = await act(t, 'recruit');
    expect([t.session.focus.kind, lines(t).at(-1)]).toEqual(['place', 'Cyril joins you.']);
  });
  it('leaves one an author\'s topic brings along to its words', async () => {
    let t = await Tiny.start(inn, { horizon: [] });
    if (!t.campaign.offered().some(o => o.id.startsWith('t__come'))) { t = await act(t, 'talk_to(party,t__ama'); }
    t = await act(t, 't__come');
    expect(t.campaign.history.at(-1)?.consequences?.map(c => [c.kind, c.handled])).toEqual([['joined', 'covered']]);
    expect(lines(t).filter(l => /joins you/.test(l))).toEqual([]);
  });
});
const hall = `
  Place hall "the hall" is room indoors.
  Company party "You" of 1 at hall.
  Hazard glass_power "The star-glass" means "Teach meteor_swarm to ally.".
  Thing glass "the star-glass" at hall is scenery {
    Marvel.
    State unwoken "A brass tube lies on a stand under an opening in the roof.".
    State woken "The glass is cracked across and shows nothing.".
    Change meet "Look through the star-glass" from unwoken to woken.
  }
  Relation glass_given().
  Rule glass_answers heard at hall when state(glass, woken) and not glass_given()
    says "Through the glass the sky is close, and you learn the way of bringing them down." {
    Assert strikes(glass_power, party). Assert glass_given(). }
  Goal false.`;
describe('a spell learned, told by its lesson or by the engine (OR-8575)', () => {
  it('leaves a wonder\'s lesson to its own line, by the lesson\'s typed identity', async () => {
    const t = await act(await Tiny.start(hall, { horizon: ['fantasy'] }), 'change_thing');
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'learned', who: 't__member_party_1',
      what: 'meteor_swarm', name: 'Meteor Swarm', owner: expect.any(String), handled: 'covered',
      witness: 'fight:learn:t__party_1:meteor_swarm' },
      { kind: 'changed', thing: 't__glass', from: 't__unwoken', to: 't__woken', handled: 'covered',
        witness: 'observation:t__glass__woken' }]);
    expect(lines(t).filter(l => /learn Meteor Swarm/.test(l))).toEqual(['You learn Meteor Swarm.']);
  });
  it('tells a spell come with no line of its lesson', async () => {
    const t = await Tiny.start(hall, { horizon: ['fantasy'] }), before = t.campaign.world;
    const after = before.apply([{ kind: 'assert', call: ModuleWriter.call('learned', 't__member_party_1', 'meteor_swarm') }]);
    const consequences = ActConsequences.of('party', before, after);
    expect(consequences).toEqual([{ kind: 'learned', who: 't__member_party_1', what: 'meteor_swarm',
      name: 'Meteor Swarm', owner: expect.any(String), handled: 'told' }]);
    const event = { action: 'x', result: 'success', elapsed: 0, changes: [], combat: [], consequences } as CampaignEvent;
    expect(ToldConsequences.of(t.campaign, event)[0]?.text).toBe('You learn Meteor Swarm.');
  });
});
