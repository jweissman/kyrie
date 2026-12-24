import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Toasts } from '../../src/presentation/toasts';
import { Depth } from '../../src/presentation/depth';
import { Emblems } from '../../src/presentation/emblems';

// Where one stands is plain at a glance (OR-11134; the owner's play, 28 December: "it's not obvious where you really
// are, if you've found the dungeon proper"): a dungeon's levels are said by their number under a mark of their own, a
// cellar only by how deep it is, and crossing into the dungeon, down it and out of it is told once, as a crossing.
const country = `
  Place green "the green" is room at 0, 0 outdoors.
  Place cellar "the cellar" is room at 0, 1 underground.
  Place pit "the Pit" is site at 1, 0.
  Place first "the first level" is level within pit. Place second "the second level" is level within pit.
  Place landing "the landing" is room within first at 0, 0 underground.
  Place gallery "the gallery" is room within first at 1, 0 underground.
  Place sump "the sump" is room within second at 0, 0 underground.
  Passage hatch "the trapdoor" is stair between green and cellar.
  Passage stair "the stair" is stair between green and landing.
  Passage drift "the passage" is path between landing and gallery.
  Passage winze "the winze" is ladder between gallery and sump.
  Company party "You" of 1 at green.
  Goal false.`;
describe('the ground the company stands on', () => {
  it('is the dungeon, by its level and its mark, only in a site laid out in levels', async () => {
    const t = await Tiny.start(country, { horizon: ['probing', 'belongings'] });
    const at = async (way: string, place: string) => {
      await t.perform(`go(t__${way},t__${place})`);
      return [Depth.where(t.screen.place), Toasts.line(t.leaf)];
    };
    expect(Depth.where(t.screen.place)).toBeUndefined();
    expect(await at('hatch', 'cellar')).toEqual(['1 level down', '']);
    expect(await at('hatch', 'green')).toEqual([undefined, '']);
    expect(await at('stair', 'landing')).toEqual(['Dungeon, level 1', 'Into the dungeon, level 1']);
    expect(await at('drift', 'gallery')).toEqual(['Dungeon, level 1', '']);
    expect(await at('winze', 'sump')).toEqual(['Dungeon, level 2', 'Down to level 2']);
    expect(await at('winze', 'gallery')).toEqual(['Dungeon, level 1', 'Up to level 1']);
    await at('drift', 'landing');
    expect(await at('stair', 'green')).toEqual([undefined, 'Out of the dungeon']);
    expect(Emblems.has('place_dungeon')).toBe(true);
  });
});
