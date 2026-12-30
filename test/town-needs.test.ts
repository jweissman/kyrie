import { describe, expect, it } from 'bun:test';
import { LoopWalk } from './support/loop-walk';
import { Tiny } from './support/tiny';
import { TownNeeds } from './support/town-needs';

// What the loop's census counts as owed to a company come home (OR-13283, OR-13447): pay for a thing done, still to be
// had in the town as it goes down again. Two led lives were red for four coin in hand that a hiring-man offers to
// whoever will dig for him, and two that look about for pay they had asked for and been given.
const village = `Place v "Ley" is settlement.
  Place v_green "the green" is room within v outdoors.
  Place v_yard "the yard" is room within v outdoors.
  Passage v_lane "the lane to the yard" is path between v_green and v_yard taking 1 minutes.
  Place den "the den" is site underground.
  Place den_in "the back of the den" is room within den underground.
  Place den_mouth "the mouth of the den" is room within den underground.
  Passage den_way "the low way" is path between den_in and den_mouth taking 1 minutes.
  Passage den_out "the way up" is path between den_mouth and v_green taking 1 minutes.
  Person hob "Hob" at v_yard { Role "a carter". Peaceable. Pronouns he. }`;
const start = (...more: string[]) => Tiny.start([village, ...more].join('\n  '), { horizon: ['bonds', 'inhabitants',
  'belongings', 'conflict', 'probing', 'care', 'needs', 'services'] });
// A topic as its author writes it: when it may be said, and what it gives. Whether the company did something for it is
// said by each spec here, by hand, and never asked of the page's rule, which is what the census asks.
interface Case { world: string[]; first?: string; when: string; gives: string }
const topic = ({ when, gives }: Pick<Case, 'when' | 'gives'>) =>
  `Topic pays with hob "Speak to Hob" when ${when} once { Says "'There,' says Hob.". On discuss { ${gives} } }`;
// What the census says of a company that stands by Hob, who would pay it.
const counted = async (c: Case) => {
  const t = await start(...c.world, topic(c), 'Company party "You" of 1 at v_yard.');
  if (c.first) { await t.perform(c.first); }
  expect(t.screen.paying).toEqual(['t__pays']);
  const needs = new TownNeeds(); needs.read({ screen: t.screen } as never, t.campaign);
  return needs.said;
};

describe('what a company come home is owed', () => {
  // data/generation/works/renewal.kyrt, {w}_dead.
  it('is due where the hounds of a ruin are dealt with, for whoever asked it', async () => {
    expect(await counted({ first: 'wait',
      world: ['Relation w_dealt(). Relation w_hunted().',
        'Initially Assert w_hunted(). Initially Assert been(party, den_in).',
        'Person hounds "the hounds" at den_in { Role "a pack". Species wolf. Numbers 3. Level 1. }',
        'Rule killed when not dead(hounds) { Slay hounds. }'],
      when: 'been(actor, den_in) and not able(hounds) and not w_dealt()',
      gives: 'Assert w_dealt(). If w_hunted() { Increase quantity(actor, gold) by 8. }' }))
      .toEqual({ met: [], unmet: ['owed'] });
  });
  // data/origins/wager/origin.kyr, wager_won.
  it('is due where a wager is won, the bell brought out of the ruin in hand', async () => {
    expect(await counted({ first: 'take_item(t__door_bell,t__member_party_1)',
      world: ['Relation wagerPaid(group). Item door_bell "the bell from the door" is bell at v_yard.',
        'Initially Assert keepsake(door_bell).'],
      when: 'carries(actor, door_bell) and not wagerPaid(actor)',
      gives: 'Assert wagerPaid(actor). Increase quantity(actor, gold) by 12. Give door_bell to hob.' }))
      .toEqual({ met: [], unmet: ['owed'] });
  });
  // data/situations/bound-howe/town.kyr, hirer_sign: from the second day, to anybody.
  it('is not a digger\'s four coin in advance, a job on offer, which is named beside', async () => {
    expect(await counted({ world: ['Relation foreman_hired(group). Relation raid_done().'],
      when: 'day(clock) >= 1 and not foreman_hired(actor) and not raid_done()',
      gives: 'Assert foreman_hired(actor). Increase quantity(actor, gold) by 4.' }))
      .toEqual({ met: [], unmet: [], offers: ['t__pays'] });
  });
  it('is owed no more once whoever looks about has asked for it, and gone on from his page', async () => {
    const t = await start('Relation cleared(). Relation paid(). Initially Assert cleared().',
      topic({ when: 'cleared() and not paid()', gives: 'Increase quantity(actor, gold) by 2. Assert paid().' }),
      'Objective word when not paid() toward hob "Tell Hob the den is clear.".',
      'Objective back when paid() toward den_in "Go back for the bones.".', 'Company party "You" of 1 at den_in.');
    // So many presses as bring them home, to Hob, and from his last word, which has the way on under it, down again.
    const { needs, stages } = await new LoopWalk(t.session, true).round(7);
    expect([t.journey.holds('paid'), stages.home, t.where()]).toEqual([true, 5, 't__den_in']);
    expect(needs).toEqual({ met: ['owed'], unmet: [] });
  });
});
