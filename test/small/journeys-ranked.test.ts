import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { KeptParts } from '../../src/presentation/kept-parts';
import { Itineraries } from '../../src/presentation/itinerary';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// Journeys led with what the company pursues (TP-06: the a1 camp had offered 36 set-outs by distance alone): toward
// an aim held or followed first, though another told-of place is nearer; then the rest, nearest first.
const country = (aimed: boolean) => `
  Place town "Hythe" is settlement. Place green "the green" is room within town outdoors.
  Place track "the track" is room outdoors.
  Place near "the near barrow" is site. Place near_door "the barrow door" is room within near outdoors.
  Place far "the far tower" is site. Place far_door "the tower foot" is room within far outdoors.
  Passage p1 "the lane" is path between green and track.
  Passage p3 "a sheep-track" is path between track and near_door. Passage p4 "the old road" is path between track and far_door.
  Company party "You" of 1 at green.
  Entity near_told: fact "There is a barrow off the track.". Entity far_told: fact "A tower stands past the moor.".
  Initially Assert established(near_told). Initially Assert established(far_told).
  Initially Assert leadsTo(near_told, near). Initially Assert knows(party, near_told).
  Initially Assert leadsTo(far_told, far). Initially Assert knows(party, far_told).
  ${aimed ? 'Objective tower when not at(party, far_door) toward far "Go to the far tower.".' : ''}`;
describe('journeys', () => {
  it('lead with the aim, though another is nearer, and are otherwise nearest first', async () => {
    const order = async (aimed: boolean) => {
      const t = await start(country(aimed));
      return Itineraries.destinations(t.campaign).map(d => d.name);
    };
    expect(await order(false)).toEqual(['the near barrow', 'the far tower']);
    expect(await order(true)).toEqual(['the far tower', 'the near barrow']);
  });
  // Where the company knows somebody to be is read from its whole memory: an aim about someone who was not here had the
  // journeys worked out again on every page (OR-13682).
  it('are kept from page to page, though an aim is about somebody who is not here', async () => {
    const t = await start(`${country(false)}
      Person widow "Aud" at far_door { Role "a widow". Ancestry human. Peaceable. }
      Objective aud when not at(party, far_door) toward widow "Ask Aud about her tower.".
      Action hum(actor: group) "Hum" { Requires able(actor). On success { Assert hummed(actor). } }
      Relation hummed(group).`);
    const told: string[] = [];
    KeptParts.told = key => { told.push(key); };
    try { await t.perform('t__hum'); } finally { KeptParts.told = undefined; }
    expect(t.screen.destinations!.map(d => d.name)).toEqual(['the far tower', 'the near barrow']);
    expect(told.filter(key => key === 'itineraries:party')).toEqual([]);
  });
});
