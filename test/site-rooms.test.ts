import { describe, expect, it } from 'bun:test';
import { SiteRooms } from './support/site-rooms';

// The pages of a site's rooms (OR-13261), in talirawe's crypt and its deepworks for a warrior and in pufopude's
// galleries for a mage. A room laden with a dead delver's pack had been read as five and six pages, and near half the
// rooms of either site were more than two. The rules themselves, on worlds of a room, are
// test/small/place-rows-gathered's and test/small/find-in-a-box's.
describe('the pages of a site\'s rooms, nobody left there to fight', () => {
  const read = async (seed: string, calling: string) => {
    const site = await SiteRooms.of(seed, calling);
    expect(new Set(site.rooms.map(r => r.at)).size).toBeGreaterThan(20);
    expect({ long: site.long(), puts: site.puts(), prizes: site.prizes(), lost: site.lost() })
      .toEqual({ long: [], puts: [], prizes: [], lost: [] });
  };
  it('are two at most to a room, a prize there on the first, a box one row, and nothing lost', () => read('talirawe', 'warrior'), 120000);
  it('are so in another country, for another calling', () => read('pufopude', 'mage'), 120000);
});
