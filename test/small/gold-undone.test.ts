import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An act done for the aim, whose own work the world has undone since, is its step once more (talirawe's warrior at
// Wrayford: the three cut down from the rail, the company taken with them, and by morning the three put back on it. The
// act had counted as done, and the page led off the leads and back to them, five times round). Once more, and not for
// as long as something undoes it. And the rail cut is a rail that hangs nobody: a state holds one value at a time, so
// what makes it so ends what the aim waits to see ended (ProcessActs.displaces).
const gatehouse = `
  Place gate "the gate" is settlement at 0, 0.
  Place road "the gate road" is room within gate at 0, 0 outdoors.
  Place leads "the leads" is room within gate at 0, 1 outdoors.
  Passage stair "the gate stair" is path between road and leads.
  Company party "You" of 1 at road.
  Thing rail "the river rail" at leads { State hanging "Three men hang under it.". State cut "It is bare.". }
  Initially Assert state(rail, hanging).
  Relation undoing(place).
  Action cut_down "Cut the three down from the rail" at leads {
    Requires state(rail, hanging). Time 1.
    On success { Assert state(rail, cut). Assert undoing(gate). }
    Result "You cut them down.".
  }
  Rule put_back when undoing(gate) and at(party, road) says "The reeve's men hang them there again."
    { Retract undoing(gate). Assert state(rail, hanging). }
  Objective bury when state(rail, hanging) toward leads "Bring the three down from the rail.".
  Goal false.`;
describe('an act whose own work the world has undone', () => {
  it('is the aim\'s step once more, and no third time', async () => {
    const t = (await Tiny.start(gatehouse, { horizon: ['services', 'needs', 'probing'] })).follow('bury');
    const gold = () => t.gold.map(a => a.label);
    await t.play('To the leads');
    expect(gold()).toEqual(['Look at the river rail']);
    await t.play('Cut the three down from the rail', 'To the gate road');
    expect(t.world.one('state', 't__rail')).toBe('t__hanging');
    await t.follow('bury').play('To the leads');
    expect(gold()).toEqual(['Look at the river rail']);
    await t.play('Cut the three down from the rail', 'To the gate road');
    await t.follow('bury').play('To the leads');
    expect(gold()).toEqual([]);
  }, 30000);
});
