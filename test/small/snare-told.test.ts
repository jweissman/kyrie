import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A mechanism set off is told by its going off, not by what lies there after (ActConsequences.happened). In the barrow
// under Riverview a hidden switch went off at the pole's end in the dark: its going off was told, "The hidden switch
// is spent" could not be seen, and the record named that one for what told of the change and of the way it opened.
const passage = (event: string) => `
  Place mouth "the mouth" is room indoors.
  Place hall "the hall" is room indoors.
  Passage run "the run" is path between mouth and hall.
  Thing snare "the hidden switch" on run {
    State primed dangerous "A flag stands a finger proud of the rest.".
    State drawn "The hidden switch is spent.".
    Change spring "Lean on the flag with the pole" from primed to drawn.
  }
  ${event}
  Company party "You" of 1 at mouth.
  Goal false.`;
const witnesses = async (event = '') => {
  const t = await Tiny.start(passage(event), { horizon: ['probing'] });
  await t.perform(t.campaign.offered().find(o => o.id.startsWith('change_thing('))!.id);
  return t.campaign.history.at(-1)?.consequences?.map(c => [c.kind, 'witness' in c ? c.witness : c.handled]);
};
describe('a mechanism set off', () => {
  it('is told by the Event of its going off, the change and the way opened alike', async () => {
    expect(await witnesses('Event snare_drawn beside run when state(snare, drawn) "The hidden switch goes off.".'))
      .toEqual([['opened', 'rule:t__snare_drawn'], ['changed', 'rule:t__snare_drawn']]);
  });
  it('is told by what is seen of it where nothing says that it went off', async () => {
    expect(await witnesses())
      .toEqual([['opened', 'observation:t__snare__drawn'], ['changed', 'observation:t__snare__drawn']]);
  });
});
