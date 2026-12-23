import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A kind as a creature table names it, its base and the overlay laid over it (OR-158): `Species hound/skeletal.` is
// the creature `Species bone_hound.` was, kind, name and all, as the catalog composes the compound name it resolves
// (data/catalog/aliases.json), so that the generation tables name no compound kind and each world draws the creatures
// it drew (s0, a1 and iscoed, every creature alike, 29 November).
describe('a kind named by its base and overlay', () => {
  it('is the creature its compound name was', async () => {
    const pairs = [['bone_hound', 'hound/skeletal'], ['bone_hound_held', 'hound/skeletal_held'],
      ['cave_spider', 'spider/great/cave'], ['earth_elemental', 'elemental/earth_element'], ['iron_golem', 'golem/iron']];
    const world = (i: 0 | 1) => Tiny.start(`Module t "x" {\n  Place room "the room" is room at 0, 0.\n`
      + `  Company party "You" of 1 at room.\n${pairs.map((p, n) => `  Person p${n} "the beasts" at room {`
        + ` Role "a beast". Species ${p[i]}. Numbers 2. Level 1. }`).join('\n')}\n}`, { horizon: ['conflict'], seed: 'composed' });
    const made = async (i: 0 | 1) => ((await world(i)).campaign.readout.creatures as unknown as { id: string }[])
      .map(c => JSON.stringify(c));
    const [was, is] = [await made(0), await made(1)];
    expect(is.length).toBe(1 + 2 * pairs.length);
    expect(is).toEqual(was);
    expect(is.some(c => c.includes('"name":"Skeletal hound 1"') || c.includes('"raceId":"hound/skeletal"'))).toBe(true);
  }, 10000);
});
