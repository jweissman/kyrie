import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The mage's first hour (the owner, 28
// November, "really dialing things back": a human of four callings; register OR-2090). Under the fallen stones the
// way down is dark, and a mage needs no candle: Light, the spell every mage learns as an apprentice, is cast out of a
// fight on whoever is to carry it, from one of the day's two first-level slots, and the dark is no longer the
// company's. A warrior has no such spell to cast. On the kernel, care and the canon (the spells), in a fragment.
const world = [
  'Place s "the stair under the fallen stones" is room at 0, 0 underground.',
  'Initially Assert unlit(s).',
  'Company party "You" of 1 at s.', 'Goal false.',
].join('\n');
const as = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
const lit = (t: Tiny) => t.campaign.fighters[0]!.statuses.some(x => x.id === 'lit');
// The row as a company of one says it ("Aud: cast Light on Aud"; with others beside, "Have Aud use Light on …").
const light = (t: Tiny) => t.journey.choices().map(c => c.label).filter(l => /^Aud: cast Light on /.test(l));
describe('Character › The mage\'s first hour', () => {
  it('casts Light in the dark out of a fight, from a first-level slot, and the company sees', async () => {
    const t = await Tiny.start(world, { party: as('mage'), horizon: ['care', 'canon'] });
    expect(lit(t)).toBe(false);
    expect(light(t)).toEqual(['Aud: cast Light on Aud']);
    const slots = t.campaign.fighters[0]!.slots![0]!;
    await t.play('Aud: cast Light on Aud');
    expect(t.campaign.fighters[0]!.slots![0]).toBe(slots - 1);
    expect(lit(t)).toBe(true);
  });
  it('offers a warrior no spell to see by', async () => {
    const t = await Tiny.start(world, { party: as('warrior'), horizon: ['care', 'canon'] });
    expect(light(t)).toEqual([]);
  });
});
