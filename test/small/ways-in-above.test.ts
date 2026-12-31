import { beforeAll, describe, expect, it } from 'bun:test';
import { AimPlaces } from '../../src/presentation/aim-places';
import { Tiny } from '../support/tiny';

// Which places outside a site are the ways into it, for an aim at one of its places (AimPlaces.holding): set out for,
// they are the first of the way there. A place above the ground is not come to from under it: the stair under the
// fallen stones comes up in the old woods, and with the aim at the woods' old ride the village's gold set out for the
// stair, whose only known way on was back by the crypt under the church, and so round and round (OR-13334).
// Nor is a house among the woods, a building and no room (OR-14008): with the aim at Undley House, and the stair known,
// s0's warrior was led down into the crypt three times with no light, and then by nothing.
const country = `
  Place town "Streamhold" is settlement.
  Place green "the green" is room within town outdoors.
  Place edge "the wood's edge" is room within town outdoors.
  Place church "the church" is room within town indoors.
  Place stair "the stair under the stones" is room within town underground 1 down.
  Place wood "the old woods" is site within town.
  Place ride "the old ride" is room within wood outdoors.
  Place stones "the fallen stones" is room within wood outdoors.
  Place house "the great house" is building within wood.
  Place hall_room "the entrance hall" is room within house indoors.
  Place barrow "the barrow" is site within town.
  Place hall "the first hall" is room within barrow underground 1 down.
  Passage out "the way out" is path between green and edge.
  Passage gate "the wood gate" is path between edge and ride.
  Passage on "the track" is path between ride and stones.
  Passage avenue "the avenue" is path between stones and hall_room.
  Passage slip "the gap in the stones" is path between stones and stair.
  Passage crypt "the crypt" is path between church and stair.
  Passage arch "the arch" is path between stair and hall.
  Passage door "the church door" is door between green and church.
  Company party "You" of 1 at green.
  Goal false.`;
describe('the ways into a site, for an aim at one of its places', () => {
  let t: Tiny;
  beforeAll(async () => { t = await Tiny.start(country, { horizon: ['exploring'] }); });
  const ways = (aim: string) => {
    return [...AimPlaces.holding({ campaign: t.campaign, screen: t.screen }, new Set([`t__${aim}`]))].sort();
  };
  it('to a place above the ground are those above it', () => {
    expect(ways('ride')).toEqual(['t__edge', 't__ride', 't__town', 't__wood']);
  });
  it('to a house above the ground are those above it', () => {
    expect(ways('house')).toEqual(['t__edge', 't__house', 't__town', 't__wood']);
  });
  it('to a place under it are those under it too', () => {
    expect(ways('hall')).toEqual(['t__barrow', 't__hall', 't__stair', 't__town']);
  });
});
