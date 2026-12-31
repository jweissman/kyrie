import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Promises between the smith and the healer (OR-13899): one is let go by its name, and the others are owed. A quarrel
// made up lets go all that is owed that day, and nothing that comes to be owed after it.
const forge = () => Tiny.start(`
  Place forge "the forge" is room.
  Entity smith: group "Pernel". Entity healer: group "Finnan".
  Entity lantern: fact "Pernel promised to carry a lantern to the stones.".
  Entity hinge: fact "Pernel promised to hang the door.". Entity nail: fact "Pernel owes for a nail.".
  Initially Assert at(smith, forge). Initially Assert at(healer, forge).
  Initially Assert doneBy(lantern, smith). Initially Assert doneTo(lantern, healer). Initially Assert owedFor(lantern).
  Initially Assert doneBy(hinge, smith). Initially Assert doneTo(hinge, healer). Initially Assert owedFor(hinge).
  Initially Assert doneBy(nail, smith). Initially Assert doneTo(nail, healer).
  Entity rope: fact "Pernel promised to mend the well-rope.". Initially Assert owedFor(rope).
  Initially Assert doneBy(rope, smith). Initially Assert doneTo(rope, healer).
  Action one "Let the lantern go" at forge { Time 1. On success { Assert letGo(lantern). } Result "It is let go.". }
  Action quarrel "Make it up" at forge { Time 1. On success { Assert letsOff(healer, smith). } Result "It is made up.". }
  Action lend "Lend a nail" at forge { Time 1. On success { Assert owedFor(nail). } Result "It is lent.". }
  Company party "You" of 1 at forge.
  Goal false.`, { horizon: ['bonds'] });
const owed = (t: Tiny) => ['lantern', 'hinge', 'rope', 'nail'].filter(f =>
  t.world.test({ kind: 'call', name: 'stillOwed', args: [`t__${f}`] }));
const owing = (t: Tiny) => t.world.test({ kind: 'call', name: 'owesWord', args: ['t__smith', 't__healer'] });

describe('promises between the same two people', () => {
  it('are let go one at a time, or all together when the quarrel is made up, and what is owed after it is owed', async () => {
    const t = await forge(), quit = () => t.journey.holds('letsOff', 't__healer', 't__smith');
    expect(owed(t)).toEqual(['lantern', 'hinge', 'rope']);
    await t.play('Let the lantern go');
    expect([owed(t), owing(t)]).toEqual([['hinge', 'rope'], true]);
    await t.play('Make it up');
    expect([owed(t), owing(t), quit()]).toEqual([[], false, false]);
    await t.play('Lend a nail');
    expect([owed(t), owing(t)]).toEqual([['nail'], true]);
  });
});
