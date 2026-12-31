import { describe, expect, it } from 'bun:test';
import { AtOnce } from './support/at-once';
import { PressedOn } from './support/pressed-on';

// A press made at once after a life's first page (test/support/at-once), a file to each world, so that they run apart.
describe('a press made at once after a life\'s first page', () => {
  it('comes to the page one made later does', () => AtOnce.same('s0'), 300000);
  it('comes to the same world, faces and words whichever way the clock has it',
    () => AtOnce.whicheverClock('s0'), 300000);
  // None of what is held stands on s0's green: the way there needs none, and takes along the few of another act alone.
  it('is answered on the page with none of it needed, where nothing held stands on its way', async () => {
    const [green] = await PressedOn.ways('s0', [['region__s1_approach_way', 'region__s1_green']]);
    expect([green!.needs, green!.took]).toEqual([[], green!.few]);
  }, 300000);
});
