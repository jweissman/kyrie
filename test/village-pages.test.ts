import { describe, expect, it } from 'bun:test';
import { Village } from '../src/world/village';
import { VillageWalk } from './support/village-walk';

// The pages of the village a life begins in (DR-510, OR-13284), walked in talirawe's farmland by a warrior; in
// pufopude's, by a mage, test/village-pages-pufopude. Whoever looks about turns each place's pages once and speaks to
// everybody once, and is to have company in ten presses: half of such a reader's presses had only turned a page, and
// every place of the village opened on four or five. The rules themselves, on worlds of a few places, are
// test/small/place-rows-gathered's.
describe('the village\'s pages', () => {
  it('are two at most to a place, each row there once', async () => {
    const v = await VillageWalk.of('talirawe', 'warrior');
    expect(new Set(v.stops.map(s => s.at))).toEqual(new Set(['approach', ...Village.places]));
    expect({ long: v.long(), waits: v.waits(), nested: v.nested(), lost: v.lost(), round: v.round(), twice: v.twice() })
      .toEqual({ long: [], waits: [], nested: [], lost: [], round: [], twice: [] });
  }, 60000);
});
