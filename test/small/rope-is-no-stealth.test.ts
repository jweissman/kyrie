import { expect, it } from 'bun:test';
import { SkillReading } from '../../src/presentation/skill-reading';
import { Tiny } from '../support/tiny';

// A stair that wants climbing or a rope, and a keeper at its head whom only the unseen go by. To one with the rope
// gathered the page said: "Slip past the gate-fishers: needs stealth or a coil of rope, and the company has neither"
// (OR-14179; the wanderer of batch 67's plays). What stands in for one skill is not said of another.
const stair = `Place lake "Whitelake" is site.
  Place read "the reading-room" is room within lake underground.
  Place head "the head of the stair" is room within lake underground.
  Place foot "the foot of the stair" is room within lake underground.
  Passage arch "the arch" is passage between read and head.
  Passage stair "the stair" is climb between head and foot needing climbing or rope.
  Person bear "the gatehouse bear" at head { Role "a bear". Species wolf. Numbers 1. Level 5. Temperament territorial.
    Lair head. Guards stair. State bear_holding blocking "The gatehouse bear stands across the way.".
    Warns "It watches you, and will not wait long.". Comes "It comes at you.". }
  Initially Assert barsFrom(bear, head).
  Company party "You" of 1 at read.
  Item coil "a coil of rope" is rope at read. Goal false.`;

it('does not say that a rope would do for going by unseen', async () => {
  const t = await Tiny.start(stair, { party: [{ name: 'Fenn', raceId: 'human', classId: 'warrior' }],
    horizon: ['probing', 'belongings', 'inhabitants', 'canon'], unread: true });
  await t.through('take_item(t__coil,t__member_party_1)', 'go(t__arch,t__head)');
  expect(SkillReading.read(t.campaign).wanting.map(w => [w.name, w.or])).toEqual([['Stealth', []]]);
});
