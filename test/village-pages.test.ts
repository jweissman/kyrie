import { describe, expect, it } from 'bun:test';
import { Village } from '../src/world/village';
import { SiteRooms } from './support/site-rooms';
import { VillageWalk } from './support/village-walk';

// The pages of the village a life begins in (DR-510, OR-13284), walked in talirawe's farmland by a warrior and in
// pufopude's, another country with another reason for coming, by a mage. Whoever looks about turns each place's pages
// once and speaks to everybody once, and is to have company in ten presses: half of such a reader's presses had only
// turned a page, and every place of the village opened on four or five. The rules themselves, on worlds of a few
// places, are test/small/place-rows-gathered's.
describe('the village\'s pages', () => {
  const read = async (seed: string, calling: string) => {
    const v = await VillageWalk.of(seed, calling);
    expect(new Set(v.stops.map(s => s.at))).toEqual(new Set(['approach', ...Village.places]));
    expect({ long: v.long(), waits: v.waits(), nested: v.nested(), lost: v.lost(), round: v.round(), twice: v.twice() })
      .toEqual({ long: [], waits: [], nested: [], lost: [], round: [], twice: [] });
  };
  it('are two at most to a place, each row there once', () => read('talirawe', 'warrior'), 60000);
  it('are so in another country, for another calling', () => read('pufopude', 'mage'), 60000);
});
// The rooms under it (OR-13261), in talirawe's crypt and its deepworks for a warrior alone, and in pufopude's galleries
// for a mage with two more. A room laden with a dead delver's pack had been read as five and six pages, and near half
// the rooms of either site were more than two.
describe('the pages of a site\'s rooms, nobody left there to fight', () => {
  const read = async (seed: string, calling: string, hired: number) => {
    const site = await SiteRooms.of(seed, calling, hired);
    expect(new Set(site.rooms.map(r => r.at)).size).toBeGreaterThan(20);
    expect({ company: site.company, long: site.long(), puts: site.puts(), prizes: site.prizes(), lost: site.lost() })
      .toEqual({ company: 1 + hired, long: [], puts: [], prizes: [], lost: [] });
  };
  it('are two at most to a room, a prize there on the first, a box one row, and nothing lost', () => read('talirawe', 'warrior', 0), 120000);
  it('are so for a company of three, in another country', () => read('pufopude', 'mage', 2), 120000);
});
