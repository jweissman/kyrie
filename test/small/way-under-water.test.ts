import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['probing'], ...options });

// A way shut with nothing there to open it by, known and stood before, is the last of a site's rooms the aim leads to
// (OR-10541; owner10's commoner: the gold went down a stair for a gallery under water, and up it again for a room it
// could go to, over and over). The seal at the stair's head, the foot below it, the gallery past the foot under water,
// and two rooms the other way, the first of them been to.
const workings = `
  Place works "the old workings" is site at 0, 0.
  Place seal "the sealed stair" is room within works at 0, 0 indoors.
  Place foot "the stair foot" is room within works at 1, 0 indoors.
  Place gallery "the low gallery" is room within works at 2, 0 indoors.
  Place hall "the long hall" is room within works at 0, 1 indoors.
  Place store "the far store" is room within works at 0, 2 indoors.
  Company party "You" of 1 at seal.
  Relation drained().
  Passage down "the stair" is stair between seal and foot taking 1 minutes.
  Passage low "the gallery" is stair between foot and gallery taking 1 minutes
    opening when drained() "Black water fills the gallery to its roof.".
  Passage across "the hall way" is stair between seal and hall taking 9 minutes.
  Passage far "the store way" is stair between hall and store taking 9 minutes.
  Entity ore: fact "The old ore lay in the workings.".
  Objective vein when not knows(party, ore) toward works "What is left of {works} is still to be found.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);
describe('a way under water', () => {
  it('is no step of the aim while a room the company can go to is left', async () => {
    const t = await start(workings);
    t.follow('vein');
    await t.play('To the stair foot');
    await t.play('To the sealed stair');
    expect(golden(t)).toEqual(['To the long hall']);
    // Back at the seal, the store past the hall still to be gone to, by a longer way than the gallery's.
    await t.play('To the long hall');
    await t.play('To the sealed stair');
    expect(golden(t)).not.toContain('To the stair foot');
    expect(t.glance.acts[0]?.label).toBe('To the long hall');
  });
  // And with every other room gone to, it is led back to no more: it was stood before and found shut (OR-11324; a
  // cleric on talirawe, led to the old workings' shaft from every room and out of it again, sixty presses of ninety).
  it('is led back to no more once it has been stood before, with nothing else left', async () => {
    const t = await start(workings);
    t.follow('vein');
    for (const to of ['stair foot', 'sealed stair', 'long hall', 'far store', 'long hall', 'sealed stair']) {
      await t.play(`To the ${to}`);
    }
    expect(golden(t)).toEqual([]);
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier' });
  });
});
