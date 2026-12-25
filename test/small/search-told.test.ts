import { describe, expect, it } from 'bun:test';
import { MillAlone } from '../support/mill-alone';
import { Placed } from '../support/placed';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';

// A search that finds nothing says so (the boredom census, BO-03): a search of a room where nothing is put away had
// ended on "You search the cloth-hall with care, a little at a time." and no more, twenty minutes gone and nothing
// said of what came of them. Where something reads a search of the place, the search is told as before, and what it
// finds is told after it. The place is said last, where what its name says of where it lies can trail it: "You search
// the Black Rhyne, behind the pens with care" read as a name pasted in (cold play 4, CL-47's 7).
// What it says of finding nothing is what was found alone, never that nothing is there: a place that keeps something a
// search cannot reach yet says what is in the way (OR-11205: twenty minutes in the wheel-pit, "Nothing is hidden here",
// over forty years of silver under the race; and the shop where the mother candle is).
const hall = `
  Place town "the town" is settlement.
  Place hall "the cloth-hall" is room within town at 0, 0 indoors.
  Place store "the back store, behind the bales" is room within town at 1, 0 indoors.
  Passage door "the door" is door between hall and store.
  Company party "You" of 1 at hall.
  Entity tally: fact "A tally-stick is pushed into a crack behind the bales, notched for a debt nobody has paid.".
  Observe tally_found at store when searched(party, store) "Behind the bales, a tally-stick, notched for a debt." teaches tally.
  Goal false.`;
describe('a search', () => {
  it('says it found nothing where nothing is put away, and tells what it finds where something is', async () => {
    const t = await Tiny.start(hall, { horizon: [] });
    expect((await Played.leg(t.session, 'search(party,t__hall)')).response).toBe(
      'With care, a little at a time, you search the cloth-hall. You find nothing but what you can already see.');
    await t.play('To the back store');
    const found = await Played.leg(t.session, 'search(party,t__store)');
    expect(found.response).toBe('With care, a little at a time, you search the back store, behind the bales.');
    expect(t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__tally'] })).toBe(true);
  });
  it('of a place that keeps something back says what is in the way, never that it is not there', async () => {
    const t = await MillAlone.lit();
    Placed.at(t.journey, 'oubliette__wheelpit');
    await t.play('Search here');
    const under = t.journey.latest;
    expect(under).toMatch(/The race covers the floor\. Whatever is under it stays there.*you search /s);
    expect(under).not.toMatch(/[Nn]othing/);
  });
});
