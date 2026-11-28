import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { RegionMarvels, type Trap } from '../../../src/world/region-marvels';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The monk's first hour (the owner, 28
// November, "really dialing things back": a human of four callings; register OR-2090). The barrow's ways are set with
// traps (data/generation/scenes/snares.json), and each calling has an answer to some: a wire across the way is gone
// over clean in one tumble by one who has the body's mastery (OR-2094: the monk's tumbling had come up nowhere in the
// reference game, and a wire had a pole's answer, a thief's and a woodsman's, none of them a monk's). A warrior,
// without it, is not offered the tumble. The trap as the generated sites write it (RegionMarvels.snare), in a fragment.
const wire = { name: 'wire trap', text: 'A dart flicks out of the wall', effect: 'Deal (1d4) piercing damage to ally.',
  source: 'trap:tripwire', mechanism: 'tripwire', sign: '' } as Trap;
const world = [
  'Place p "the long passage" is room at 0, 0.',
  'Place p_box "the light-box" is room at 0, 1.',
  'Passage p_slot "the slot of the light-box" is tunnel between p and p_box taking 2 minutes.',
  ...RegionMarvels.snare({ id: 'p', way: 'p_slot', trap: wire }),
  'Company party "You" of 1 at p.', 'Goal false.',
].join('\n');
const as = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
// Offered on the way it lies across, as what is done at a thing on a way is (the way's row, then the act).
const tumble = 'To the light-box — go over the wire in one clean tumble, touching nothing';
const offered = (t: Tiny) => t.journey.choices().map(c => c.label)
  .filter(l => /go over the wire in one clean tumble/.test(l));
describe('Character › The monk\'s first hour', () => {
  it('goes over the barrow\'s wire in one clean tumble, and the way is safe', async () => {
    const t = await Tiny.start(world, { party: as('monk'), horizon: ['probing'] });
    await t.play('To the light-box — look closely at the wire across the way');
    expect(offered(t)).toEqual([tumble]);
    await t.play(tumble);
    expect(t.world.related('state').find(f => f.args[0] === 't__p_snare')?.args[1]).toBe('t__made_safe');
  });
  it('offers a warrior no tumble over it', async () => {
    const t = await Tiny.start(world, { party: as('warrior'), horizon: ['probing'] });
    await t.play('To the light-box — look closely at the wire across the way');
    expect(offered(t)).toEqual([]);
  });
});
