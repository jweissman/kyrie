import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { DeepRooms } from '../../../src/world/deep/deep-rooms';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The warrior's first hour (the owner, 28
// November, "really dialing things back": a human of four callings; register OR-2090). At the foot of the barrow's
// stair a stone chest opens to three bosses pressed in the order a frieze elsewhere shows; a warrior's back breaks its
// lid off without the order, an hour's work that crushes what the chest held, and a thief's hands feel for its catch
// (OR-2093). A mage has neither. The chest as the deep sites write it (rooms.kyrt's order), in a fragment.
const words = { chest: 'a stone chest with three carved bosses', chestseen: 'A stone chest stands against the wall.',
  chestopen: 'The stone chest stands open.', frieze: 'the painted frieze', friezeseen: 'A frieze is painted here.',
  known: 'The order of the procession.', readlabel: "Read the makers' marks on the chest", lore: 'The count.',
  loreno: 'The marks are worn.', forcelabel: "Break the chest's lid off by main force",
  force: 'It takes an hour, and the lid comes off in two pieces. What the chest held is crushed under it.',
  picklabel: 'Feel behind the bosses for the catch', pick: 'The lid swings up.', pickno: 'The bosses spring back.' };
const world = [
  'Place f "the foot of the stair" is room at 0, 0.', 'Place b "the hall of the bones" is room at 0, 1.',
  ...DeepRooms.section('order', { ...words, id: 'f_order', room: 'f', friezeroom: 'b' }),
  'Item f_order_gift "a hand mirror" is hand_mirror in f_order.',
  'Company party "You" of 1 at f.', 'Goal false.',
].join('\n');
const as = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
const labels = (t: Tiny) => t.journey.choices().map(c => c.label);
describe('Character › The warrior\'s first hour', () => {
  it('breaks the chest\'s lid off by main force, and what it held is crushed', async () => {
    const t = await Tiny.start(world, { party: as('warrior'), horizon: ['probing'] });
    expect(labels(t)).toContain("Break the chest's lid off by main force");
    expect(labels(t).filter(l => l.startsWith('Feel behind the bosses'))).toEqual([]);
    await t.play("Break the chest's lid off by main force");
    expect(t.world.related('state').find(f => f.args[0] === 't__f_order')?.args[1]).toBe('t__open');
    expect(t.world.related('inside').some(f => f.args[0] === 't__f_order_gift')).toBe(false);
  });
  it('offers a mage neither the force nor the catch, and a thief the catch', async () => {
    const mage = await Tiny.start(world, { party: as('mage'), horizon: ['probing'] });
    expect(labels(mage).filter(l => /main force|Feel behind/.test(l))).toEqual([]);
    const thief = await Tiny.start(world, { party: as('thief'), horizon: ['probing'] });
    expect(labels(thief).some(l => l.startsWith('Feel behind the bosses for the catch'))).toBe(true);
  });
});
