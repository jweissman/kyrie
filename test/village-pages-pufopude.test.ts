import { describe, expect, it } from 'bun:test';
import { Village } from '../src/world/village';
import { VillageWalk } from './support/village-walk';

// The village's pages (test/village-pages), in pufopude, by a mage: another country, another reason for coming.
describe('the village\'s pages', () => {
  it('are two at most to a place, each row there once', async () => {
    const v = await VillageWalk.of('pufopude', 'mage');
    expect(new Set(v.stops.map(s => s.at))).toEqual(new Set(['approach', ...Village.places]));
    expect({ long: v.long(), waits: v.waits(), nested: v.nested(), lost: v.lost(), round: v.round(), twice: v.twice() })
      .toEqual({ long: [], waits: [], nested: [], lost: [], round: [], twice: [] });
  }, 60000);
});
