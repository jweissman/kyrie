import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HeldActs } from '../../src/presentation/held-acts';

// The row that takes an aim up says it is a decision, in its own words, never the deed it bids (OR-8003). In the
// customs-house, Owain out on the landing, the first of the four had read "Ask Owain how many head came down"; pressed,
// it only took up the aim ("You set your mind to it."), and its note "take it up as your aim" was dropped at 390 wide.
// Pressed, it is told as taking up an aim, never as the deed, and not by the aim's words again (the row said them).
const world = (aim: string) => `
  Place house "the customs-house" is room at 0, 0.
  Place landing "the landing" is room at 1, 0 outdoors.
  Passage door "the door" is path between house and landing.
  Company party "You" of 1 at house.
  Person owain "Owain" at landing { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Objective head when true toward landing "${aim}".
  Goal false.`;

describe('the row that takes up an aim worded as a question', () => {
  it('is said as resolving to ask, with its note, and told as an aim taken up', async () => {
    const t = await Tiny.start(world('Ask Owain how many head came down.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__head');
    expect(take).toMatchObject({ label: 'Resolve to ask Owain how many head came down',
      note: 'take it up as your aim' });
    // No row of the four is worded as the deed while it only takes up the aim.
    expect(t.glance.acts.filter(a => a.label === 'Ask Owain how many head came down')).toEqual([]);
    await t.perform(take!.command!);
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(told).toContain(HeldActs.made);
    expect(told).not.toMatch(/set your mind|how many head/);
  });
  it('is said by taking it up where the aim says how things stand, its words beside it', async () => {
    const t = await Tiny.start(world('Fifty coin by market day, owed to Owain.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__head');
    expect(take).toMatchObject({ label: HeldActs.taking, note: 'Fifty coin by market day' });
    await t.perform(take!.command!);
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain(HeldActs.made);
  });
});
