import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Setting } from '../../src/creation/protocol';
import { CreationReview } from '../../src/creation/creation-review';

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
