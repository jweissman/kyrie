import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// One place of one name on the map, gone to by its id (OR-9212; the owner, 21 December: "World map doesn't use proper
// identifiers -- can match two POIs with the same name, and highlight one while navigating you to the other"). On
// nuvabefu Stonegate is two places: the ground in Darkwood the site stands on, which the map marks and rings, and the
// site itself, a timbered adit, gone into from it. "Set out for Stonegate" had been the site's, its journey going on
// past the ground the map rang into the adit's mouth. A site whose door bears its name is set out for by its door:
// one row named Stonegate, to the place the map draws (Itineraries.destinations).
const stonegate = `
  Place wood "Darkwood" is wilderness at 0, 0.
  Place heart "the heart of the wood" is room within wood at 0, 0 outdoors.
  Place water "the water" is room within wood at 1, 0 outdoors.
  Place ground "Stonegate" is room within wood at 2, 0 outdoors.
  Place gate "Stonegate" is site within wood at 3, 0.
  Place mouth "the adit's mouth" is room within gate at 3, 0 underground 1 down.
  Passage trail "the trail" is path between heart and water taking 20 minutes.
  Passage track "the track" is path between water and ground taking 20 minutes.
  Passage way_in "the way in" is tunnel between ground and mouth taking 2 minutes.
  Company party "You" of 1 at heart.
  Goal false.`;
describe('a site and the ground of its name', () => {
  it('are one place to set out for, the ground the map draws, and the journey goes there', async () => {
    const t = await Tiny.start(stonegate, { horizon: [] });
    for (const step of ['go(t__trail,t__water)', 'go(t__track,t__ground)', 'go(t__way_in,t__mouth)',
      'go(t__way_in,t__ground)', 'go(t__track,t__water)', 'go(t__trail,t__heart)']) { await t.perform(step); }
    const named = (t.screen.destinations ?? []).filter(d => d.name === 'Stonegate').map(d => d.id);
    expect(named).toEqual(['t__ground']);
  });
});
