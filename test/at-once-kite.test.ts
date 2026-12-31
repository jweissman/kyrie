import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { AtOnce } from './support/at-once';
import { NotedLife } from './support/noted-life';
import { PressedOn } from './support/pressed-on';

// A press made at once after a life's first page (test/support/at-once), a file to each world, so that they run apart.
describe('a press made at once after a life\'s first page', () => {
  it('comes to the page one made later does', () => AtOnce.same('kite'), 300000);
  // The way to kite's green waits for what stands there and for no more. The next press, to the barracks, needs none,
  // and takes up what waits at the inn, where a third would have waited for it (PendingPlacements.alongside, OR-13897).
  it('is answered on the page before the rest is taken up, and its record plays again', async () => {
    const [green, hall] = await PressedOn.ways('kite',
      [['region__s1_approach_way', 'region__s1_green'], ['fellowship__door_a', 'fellowship__hall_a']]);
    expect(green!.needs.length).toBeGreaterThan(0);
    expect(green!.took).toEqual(green!.needs);
    expect([hall!.needs, hall!.few.length > 0]).toEqual([[], true]);
    expect(hall!.took).toEqual(hall!.few);
  }, 300000);
});
describe('a press made while the world still holds some back', () => {
  beforeAll(NotedLife.begin);
  afterAll(NotedLife.end);
  it('is kept with its frame, and the same life goes on from it', () => NotedLife.keeps('kite', 'wanderer'), 240000);
});
