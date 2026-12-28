import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Setting } from '../../src/creation/protocol';
import { CreationReview } from '../../src/creation/creation-review';
import { CreationAsks } from '../../src/creation/creation-asks';
import { FirstChoice } from '../../src/creation/first-choice';
import { LifeOffers } from '../../src/world/life-offers';

// Creation's preview and its choice are told apart (OR-255, the first blind cold play's P2, P4): a row come to (the
// pointer, the arrow keys) or pressed is read of beside the question, and held it is taken (OR-1975: a tap had still
// taken a sign blind on a phone), which had been said nowhere, so that the careful reader pressed Catfolk to read of
// it, and it was chosen. The engine says so where each way is first asked (OR-2228: the making teaches its grammar in
// turn): a press at the first step, how one presents; a hold at the first step held, the people's; and no step after.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'flow', names)] };
describe('creation\'s first step', () => {
  it('says that a press chooses at the first, and at the first held that a press reads and a hold takes, once each', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    expect(flow.steps().filter(s => s.how).map(s => [s.id, s.how])).toEqual([['presenting', CreationReview.hows.tap],
      ['you', 'From here a choice is held: press one to read of it; hold it, or press it again, to take it. Back undoes the choice.']]);
    flow.choose('presenting', 'she'); flow.choose('you', 'human');
    expect(flow.steps().slice(2).filter(s => s.how).map(s => s.id)).toEqual([]);
  });
});
// OR-11564 (cold play, 25 December): New Game promised "Your people … and what you did before", and the making asked
// neither. Its words are read from what is offered, and are the steps the flow asks of every life, in its order.
describe('the promise of making a character', () => {
  it('names the steps the flow will ask of every life, and no other', () => {
    const hang = ['specialty', 'trade', 'card'];
    for (const offers of [undefined, LifeOffers.reference(), LifeOffers.elsewhere(['human']),
      LifeOffers.elsewhere(['human', 'dwarf'])]) {
      const flow = new CreationFlow({ ...setting, ...offers ? { offers } : {} }, Creation.catalog());
      expect(CreationAsks.of(offers)).toEqual(flow.steps().map(s => s.id).filter(id => !hang.includes(id)));
    }
  });
  it('is the row\'s own line, and in the first country no people and no former life', () => {
    const say = FirstChoice.step({ offers: LifeOffers.reference() }).cards.find(c => c.id === 'build')!.say;
    expect(say).toBe('How you present, the stars you were born under, your standing, your calling, your name and a perk.');
  });
});
