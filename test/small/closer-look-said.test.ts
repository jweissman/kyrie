import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// "A closer look would tell you something" only of a look, never of the aim's own step (OR-10026; the careful reader's
// second run, P32 then P42-43): over the match struck in the oubliette's dark, the gold row's knowledge was said as a
// closer look, and the reader searched the pit, which held nothing. The aim's step that would teach says what doing it
// would show; a thing lying about to be looked at keeps its closer look.
const lane = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Thing tablet "a wax tablet in a wooden case" at lane {
    State shut "A wax tablet in a wooden case lies on the step, its wax scratched in rows.".
    State read "Rows of notches: so many oaks, felled by night.".
    Change read "Read the strokes on the wax tablet" from shut to read.
  }
  Entity oak: fact "Someone was felling the Hall's oak by night.".
  Observe tablet_learned at lane of tablet as reading when state(tablet, read) "The count of oak cut by night." teaches oak.
  Objective count when not knows(party, oak) toward lane "Count the oaks felled by night.".
  Company party "You" of 1 at lane.
  Goal false.`;
const said = (t: Tiny) => Object.entries(t.glance.grounds ?? {}).filter(([id]) => id === 'change_thing(t__tablet_read)')
  .flatMap(([, g]) => g).find(g => g.aspect === 'knowledge')?.said;
describe('a knowledge ground', () => {
  it('is a closer look of a thing to look at, and what doing it would show of the aim\'s step', async () => {
    const t = await Tiny.start(lane, { horizon: ['canon', 'probing'],
      party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior', perk: 'keen_eyed' }] });
    expect(said(t)).toBe('a closer look would tell you something');
    t.follow('count');
    expect(said(t)).toBe('doing it would show you more');
  });
});
