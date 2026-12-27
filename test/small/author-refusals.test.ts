import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { CampaignLint } from '../../src/cli/campaign-lint';
import { NearestNames } from '../../src/nearest-names';

// What an author is told who writes a name there is none of: the names it was most likely meant for, and where they are
// all listed (The Bumping at Fendley's friction, 26 December: closed lists "with no discoverable list short of an
// error"). And a lane that ends in somebody's kitchen, which had been refused.
const world = (person: string, way = '') => `Place road "the road" is room outdoors. Place yard "the yard" is room outdoors.
  Place house "the house" is building. Place kitchen "the kitchen" is room within house.
  Place parlour "the parlour" is room within house. Passage gate "the gate" is passage between road and yard. ${way}
  Company party "You" of 1 at road. Person ann "Ann Holt" at road { Role "a hand". ${person} } Goal false.`;
const refused = async (person: string) => {
  try { await Tiny.start(world(person), { horizon: ['inhabitants'] }); return ''; } catch (e) { return (e as Error).message; }
};
describe('what an author is told', () => {
  it('of a profession, a background or a people there is none of, with the nearest there are', async () => {
    expect(await refused('Profession rememberer.')).toContain('unknown profession rememberer (there are boatman, herbalist');
    expect(await refused('Profession beadle.')).toContain('beadle is a background, not a profession: write Background beadle.');
    expect(await refused('Background beedle.')).toMatch(/unknown background beedle \(nearest are beadle, .*bin\/kyrie list professions/);
    expect(await refused('Ancestry giantess.')).toMatch(/unknown people or creature giantess \(there are human, .*bin\/kyrie list ancestries/);
    expect(NearestNames.of('xyzzy', ['beadle', 'baker'])).toEqual([]);
  });
  it('of a road with both ends in a house, and not of a lane that comes to a kitchen', async () => {
    const said = async (way: string) => {
      const t = await Tiny.start(world('Peaceable.', way), { horizon: ['inhabitants'] });
      const lint = new CampaignLint('tiny', t.session);
      lint.passages();
      return lint.findings.filter(f => f.check === 'passage').map(f => f.message);
    };
    expect(await said('Passage lane "the lane" is road between yard and kitchen taking 20 minutes.')).toEqual([]);
    expect(await said('Passage hall "the hall" is road between parlour and kitchen.'))
      .toEqual(['t__hall is a road with both ends indoors: within a house it is a door, a stair or a passage']);
  });
});
