import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RegionWoods } from '../../src/world/region-woods';
import type { Settlement } from '../../src/world/region-writer';

// The authoring exercise of r4 §18 (18 December): the herb-wife's advice grounds a question (whose dogs the boar had),
// and reading her right (insight) opens the way to the boar's wallow.
const woods = (sky: string) => [
  'Place n "Newmeet" is settlement at 0, 0.',
  'Place n_green "the market-place" is room within n at 1, 1 outdoors.',
  'Place elsewhere "somewhere else" is room.',
  'Person n_innkeeper "Sable" at n_green { Role "herb-wife". Ancestry human. Peaceable. }',
  'Person n_priest "Ida" at n_green { Role "shrine-keeper". Ancestry human. Peaceable. }',
  `Thing sky "the sky" at n is scenery { State weather_fair "Fair.". State weather_${sky} "${sky}.". }`,
  `Initially Assert state(sky, weather_fair).`,
  ...RegionWoods.lines({ id: 'n', name: 'Newmeet' } as Settlement,
    { w: 'n_ud', site: 'the barrow', old: 'the Barrow-Kin', sky: ['fair', sky] }),
].join('\n');
const call = (name: string, ...args: string[]) => ({ kind: 'call' as const, name, args });
describe('whose dogs the boar had', () => {
  it('is asked on what was told, and read right shows the way to the wallow', async () => {
    const t = await Tiny.start(`${woods('rainy')}\nCompany party "You" of 1 at n_green.\nGoal false.`);
    await t.play('Talk to Sable', 'Ask Sable about the old woods', 'Ask Sable whose dogs the boar had');
    expect(t.journey.page).toMatch(/Two good dogs/);
    await t.play('Ask Sable where the boar lies up');
    const known = t.world.test(call('knows', 'party', 't__n_wood_tracks'));
    expect(t.journey.page).toMatch(known ? /Follow the churned ground/ : /will say no more/);
  });
});
