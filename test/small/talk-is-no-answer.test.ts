import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Keepers } from '../../src/process/keepers';

// What answers whoever keeps a place (Keepers.answered) is an act that does something about them: what the page says of
// a danger far off, and whether it leads there, goes by it (Guarded.far). Somebody asked about a beast, in a topic that
// says it lives, does nothing about it (OR-12161: a lone warrior had been led to the tower a wyvern keeps with no word
// of it, since whoever sent the company there would hear that it was left alive). A topic put to the keeper itself, one
// whose words do something to it, and an act that names it, each are an answer.
const place = `Place green "the green" is room outdoors. Place tower "the tower" is room.
  Passage road "the road" is road between green and tower taking 1 hour.
  Person smith "Hale" at green { Role "smith". Peaceable. }
  Person wyvern "the wyvern" at tower { Role "a wyvern". Species wyvern. Level 4. Temperament territorial. }
  Company party "You" of 1 at green.`;
class Yard {
  static async answered(more: string): Promise<boolean> {
    const { campaign } = await Tiny.start(`${place}\n${more}\nGoal false.`, { horizon: ['inhabitants'] });
    const [keeper] = Keepers.bands(campaign, 't__tower');
    expect(keeper).toBe('t__wyvern');
    return Keepers.answered(campaign, keeper!);
  }
}
describe('what answers a keeper', () => {
  it('is not somebody\'s talk of it', async () => {
    expect(await Yard.answered('Topic left with smith "Say you left the wyvern be" when able(wyvern) once { Says "\'Did you.\'". }'))
      .toBe(false);
  });
  it('is talk that does something about it, talk with the keeper itself, or an act that names it', async () => {
    const each = ['Topic drive with smith "Have the wyvern driven off" when able(wyvern) once { Says "\'Done.\'". On discuss { Assert routed(wyvern). } }',
      'Topic parley with wyvern "Speak to the wyvern" when true once { Says "It listens.". }',
      'Action smoke "Smoke the tower out" at green { Requires able(wyvern). On success { Assert routed(wyvern). } Result "It goes.". }'];
    expect(await Promise.all(each.map(m => Yard.answered(m)))).toEqual([true, true, true]);
  });
});
