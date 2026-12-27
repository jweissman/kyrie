import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A way into a town from outside it is said by the town ("Enter Brookhold"), and where two ways here go into the one
// town, both had been: on the Pelham road fowigono's thief had "Enter Brookhold" twice for nine pages, and at two other
// towns besides (OR-12174). Each then keeps its own words.
const road = (more = '') => `
  Place vale "the vale" is region.
  Place camp "the camp" is site within vale. Place road "the road" is room within camp outdoors.
  Place town "Brookhold" is settlement within vale.
  Place green "the green" is room within town outdoors.
  Place mill "the mill" is room within town outdoors.
  Passage gate "the gate" is path between road and green.
  ${more}
  Company party "You" of 1 at road.
  Goal false.`;
const ways = (t: Tiny) => t.glance.acts.map(a => a.label).sort();
describe('a town seen from the road', () => {
  it('is entered by its name where one way goes into it, and by each way\'s own words where two do', async () => {
    expect(ways(await Tiny.start(road(), { horizon: ['probing'] }))).toEqual(['Enter Brookhold']);
    const two = await Tiny.start(road('Passage ford "the ford" is path between road and mill.'), { horizon: ['probing'] });
    expect(ways(two)).toEqual(['To the green', 'To the mill']);
  });
});
