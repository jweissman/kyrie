import { describe, expect, it, spyOn } from 'bun:test';
import { World } from 'kyr-lang';
import { Outcome } from '../../src/presentation/outcome';
import { Tiny } from '../support/tiny';

// Blue promises something to learn, and the act it is drawn for teaches the company something it did not make so
// itself (the owner, 12 November: "a blue pip with no blue reply"; M21's playability list, PL-03). The road's meetings
// keep what the company did as a thing it knows (`Assert wayIn(cart_bargained). Assert knows(actor, cart_bargained)`),
// and that had drawn the wagoner's "Offer him a hand" blue in every origin's opening: a sack and a coin, and nothing
// learned. A verge with a wagoner: a deed to be done for him, and a question that teaches.
const verge = `
  Place vale "the vale" is settlement.
  Place verge "the verge" is room within vale at 0, 0 outdoors.
  Company party "You" of 1 at verge.
  Relation wayIn(entity).
  Person carter "the wagoner" at verge { Role "a wagoner with a wheel in the ditch". Ancestry human. Peaceable. Pronouns he. }
  Entity hand_given: fact "On the road you got a wagoner out of the ditch for a coin.".
  Entity mill_burned: fact "The mill at the ford burned in the spring, and nobody knows who lit it.".
  Action lend_hand(actor: group, site: place) "Offer the wagoner a hand, for a coin" {
    Speaker carter.
    Requires able(actor) and company(actor) and at(actor, site) and at(carter, site) and not wayIn(hand_given).
    Time 3.
    On success { Assert wayIn(hand_given). Assert knows(actor, hand_given). Increase quantity(actor, gold) by 1. }
    Result "'A coin, then,' says the wagoner, and the cart comes up out of the ditch.".
  }
  Topic ask_mill with carter "Ask the wagoner about the mill" when true once {
    Says "'Burned in the spring,' he says. 'Nobody knows who lit it.'".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Observe verge_scene at verge when true "A cart stands canted in the ditch, the wagoner's shoulder to the wheel.".
  Goal false.`;

describe('blue on someone, beside a deed done for them', () => {
  it('is for the question that teaches, and that question teaches', async () => {
    const t = await Tiny.start(verge, { horizon: [] });
    // The talk, not the deed beside it, led for its own sake, no knowledge (test/small/person-deed-led).
    const talk = t.glance.acts.find(a => a.choice === 't__carter#talk')!;
    expect(talk.aspects).toContain('knowledge');
    const hand = t.glance.acts.find(a => a.command === 't__lend_hand');
    expect(hand).toBeDefined();
    expect(hand!.aspects).not.toContain('knowledge');
    expect(talk.inside!.filter(i => i.aspects.includes('knowledge')).map(i => i.command)).toEqual(['t__ask_mill']);
    await t.perform('t__ask_mill');
    expect(t.world.test({ kind: 'call', name: 'knows', args: [t.campaign.playerActor!, 't__mill_burned'] })).toBe(true);
  });
  it('is gone once the question is asked: the hand is a deed, not something to learn', async () => {
    const t = await Tiny.start(verge, { horizon: [] });
    await t.perform('t__ask_mill');
    const talk = t.look().glance.acts.find(a => a.choice === 't__carter#talk');
    expect(talk?.aspects ?? []).not.toContain('knowledge');
    expect((talk?.inside ?? []).filter(i => i.aspects.includes('knowledge'))).toEqual([]);
    const hand = t.glance.acts.find(a => a.command === 't__lend_hand');
    expect(hand).toBeDefined();
    expect(hand!.aspects).not.toContain('knowledge');
  });
});

// What a question would teach wakes only the teaching that turns on that very fact (OR-5350: each question at a1's
// innkeeper had woken all 232 lessons that ask whether the company knows anything, and made the world as it would leave
// it for each: 80 ms of a life's first way into the town). A carter's question teaches of the mill, which the yard then
// tells more of; the other lessons, of things the question does not teach, cost it nothing.
describe('what a question would teach', () => {
  const others = Array.from({ length: 6 }, (_, i) => `
  Entity rumour${i}: fact "Rumour ${i} of the ford.".
  Entity deeper${i}: fact "What lies behind rumour ${i}.".
  Observe hears${i} at verge when knows(party, rumour${i}) "Rumour ${i} comes clear." teaches deeper${i}.`).join('');
  const told = verge.replace('  Goal false.', `${others}
  Entity lamp_seen: fact "A lamp was seen at the mill the night it burned.".
  Observe lamp_told at verge when knows(party, mill_burned) "A lamp had stood in the mill window." teaches lamp_seen.
  Goal false.`);
  it('counts what learning it shows, and makes no world for a lesson it does not touch', async () => {
    const t = await Tiny.start(told, { horizon: [] });
    const act = (id: string) => t.campaign.offered().find(x => x.schema === id)!;
    const ask = act('t__ask_mill'), deed = act('t__lend_hand');
    const made = spyOn(World.prototype, 'apply');
    try {
      expect([...Outcome.taught(t.campaign.module, t.world, ask, 'party')].sort())
        .toEqual(['t__lamp_seen', 't__mill_burned']);
      const after = made.mock.calls.length;
      Outcome.taught(t.campaign.module, t.world, deed, 'party');
      expect(made.mock.calls.length).toBe(after);
    } finally { made.mockRestore(); }
  });
});
