import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim's condition said through a Query of its module is waited on as the same condition written out (OR-11288): the
// act that ends it is the aim's step, and so is the act that a rule ending it waits on. Wrayford's glossary had to say
// `state(rail, hanging)` in full wherever an aim asked whether the three still hung.
const gatehouse = (asked: string) => `
  Place gate "the gate" is settlement.
  Place road "the gate road" is room within gate outdoors.
  Place leads "the leads" is room within gate outdoors.
  Passage stair "the gate stair" is path between road and leads.
  Company party "You" of 1 at leads.
  Thing rail "the river rail" at road { State hanging "Three men hang under it.". State cut "It is bare.". }
  Initially Assert state(rail, hanging).
  Relation rung(place).
  Query stillHanging() means state(rail, hanging).
  Query hangsOn(what: entity) means state(what, hanging).
  Query anyLeft() means stillHanging() and not rung(gate).
  Query someoneUp() means memberOf(?m, party) and state(rail, hanging).
  Action whistle "Whistle over the water" at leads { Requires true. Time 1. Result "Nothing answers.". }
  Action cut_down "Cut the three down from the rail" at leads {
    Requires state(rail, hanging). Time 1.
    On success { Assert state(rail, cut). }
    Result "You cut them down.".
  }
  Objective bury when ${asked} "Bring the three down from the rail.".
  Goal false.`;
const led = async (asked: string) =>
  (await Tiny.start(gatehouse(asked), { horizon: ['services', 'needs', 'probing'], follow: 'bury' })).gold.map(a => a.label);
describe('an aim asked through a named condition', () => {
  it('leads to the act that ends it, as the same condition written out does', async () => {
    const written = await led('state(rail, hanging)');
    expect(written).toEqual(['Cut the three down from the rail']);
    expect(await led('stillHanging()')).toEqual(written);
    expect(await led('hangsOn(rail)')).toEqual(written);
  }, 30000);
  // A part of it anyone answers hides nothing: written out, it leads there too (OR-11559).
  it('and where a part of the condition looks for whoever answers it', async () => {
    expect(await led('someoneUp()')).toEqual(await led('memberOf(?m, party) and state(rail, hanging)'));
    expect(await led('someoneUp()')).toEqual(['Cut the three down from the rail']);
  }, 30000);
  it('and through one named in another', async () => {
    expect(await led('anyLeft()')).toEqual(await led('state(rail, hanging) and not rung(gate)'));
  }, 30000);
});
