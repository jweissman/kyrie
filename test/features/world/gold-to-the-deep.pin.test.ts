import { describe, expect, it } from 'bun:test';
import { GoldFollower } from '../../support/gold-follower';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the deep (the owner's play of 28
// November, afternoon, the third time that day: "I still feel like I'm wandering and can't find a dungeon"; OR-2036,
// OR-2130). Each life the creation page offers in the reference country, begun as the page begins it and played by
// the gold alone (the row drawn in the aim's gold; where none is, the aim taken up, the player's own choice; in a
// talk with nothing gold, leaving it: GoldFollower), stands at the stair under the fallen stones within a dozen acts.
// Where the gold had stopped:
// - the brothers' letter given, the errand's next part was not followed on, and no way out of the shrine was gold
//   (the field path up from the town's heart was no part of the way the stones were told by);
// - the lost sister, on the road in, the same;
// - the debt, at the store: the house its aim sends the company to was known by name and not by its door;
// - come over the hills, at the woodwright's: his question (what brings the company up to the woods) was answered by
//   nothing gold, and the talk was left and taken up again until the walk gave up;
// - and on the old ride the gold went round by the burners' clearing, not up the slope to the stones.
describe('World › Gold to the deep', () => {
  it('leads every life creation offers on s0 to the stair under the stones by gold within twelve acts', async () => {
    const offered = await GoldFollower.offered('s0');
    expect(offered.length).toBeGreaterThanOrEqual(5);
    const walked = [];
    for (const origin of offered) { walked.push(await GoldFollower.walk('s0', origin)); }
    expect(walked.filter(w => !w.reached || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`))
      .toEqual([]);
  }, 300000);
});
