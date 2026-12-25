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
  Place house "the merchant's house" is building at 0, 2. Place hall "the hall" is room within house at 0, 0.
  Place under "the cellars" is level within house. Place vault "the wine vault" is room within under at 0, 1 underground.
  Place pit "the Pit" is site at 1, 0.
  Place first "the first level" is level within pit. Place second "the second level" is level within pit.
  Place landing "the landing" is room within first at 0, 0 underground.
  Place gallery "the gallery" is room within first at 1, 0 underground.
  Place sump "the sump" is room within second at 0, 0 underground.
  Passage hatch "the trapdoor" is stair between green and cellar.
  Passage door "the door" is path between green and hall. Passage steps "the cellar steps" is stair between hall and vault.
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
    // The one level under a house is its cellar, though its author laid it out as a level (OR-11170).
    await at('door', 'hall');
    expect(await at('steps', 'vault')).toEqual(['1 level down', '']);
    expect(await at('steps', 'hall')).toEqual([undefined, '']);
    await at('door', 'green');
    expect(await at('stair', 'landing')).toEqual(['Dungeon, level 1', 'Into the dungeon, level 1']);
    expect(await at('drift', 'gallery')).toEqual(['Dungeon, level 1', '']);
    expect(await at('winze', 'sump')).toEqual(['Dungeon, level 2', 'Down to level 2']);
    expect(await at('winze', 'gallery')).toEqual(['Dungeon, level 1', 'Up to level 1']);
    await at('drift', 'landing');
    expect(await at('stair', 'green')).toEqual([undefined, 'Out of the dungeon']);
    expect(Emblems.has('place_dungeon')).toBe(true);
  });
  // OR-11155: with a climb in from the hillside, every level below the first had read one too few on all sixteen deep
  // sites of eight worlds, and the first descent said nothing. A level is numbered by its place in its site.
  it('numbers a dungeon\'s levels from the top, whatever way leads in, and tells the first descent', async () => {
    const t = await Tiny.start(`
      Place hill "the hillside" is room at 0, 0 outdoors.
      Place tower "the tower" is site at 1, 0.
      Place floor "the ground floor" is level within tower. Place top "the crypt" is level within tower.
      Place middle "the halls" is level within tower. Place last "the old dark" is level within tower.
      Place porch "the porch" is room within floor at 0, 0.
      Place vent "the light-box" is room within top at 0, 0 underground.
      Place hall "the long hall" is room within middle at 0, 0 underground.
      Place dark "the shore" is room within last at 0, 0 underground.
      Place cave "the dry cave" is room at 3, 0 underground. Place sump "the wet cave" is room at 4, 0 underground.
      Passage door "the door" is path between hill and porch.
      Passage stair "the stair" is stair between porch and vent.
      Passage climb "the climb" is climb between hill and vent.
      Passage steps "the steps" is steps between vent and hall.
      Passage drop "the crawl" is crawl between hall and dark.
      Passage mouth "the cave's mouth" is path between hill and cave.
      Passage shaft "the shaft" is shaft between cave and sump.
      Company party "You" of 1 at hill.
      Goal false.`, { horizon: ['probing', 'belongings'] });
    const at = async (way: string, place: string) => {
      await t.perform(`go(t__${way},t__${place})`);
      return [Depth.where(t.screen.place), Toasts.line(t.leaf)];
    };
    expect(await at('climb', 'vent')).toEqual(['Dungeon, level 1', 'Into the dungeon, level 1']);
    expect(await at('steps', 'hall')).toEqual(['Dungeon, level 2', 'Down to level 2']);
    expect(await at('drop', 'dark')).toEqual(['Dungeon, level 3', 'Down to level 3']);
    expect(t.screen.place.depth).toBe(3);
    await at('drop', 'hall');
    await at('steps', 'vent');
    expect(await at('climb', 'hill')).toEqual([undefined, 'Out of the dungeon']);
    // A cave walked into is one down, and the cave under it two.
    expect(await at('mouth', 'cave')).toEqual(['1 level down', '']);
    expect(await at('shaft', 'sump')).toEqual(['2 levels down', '']);
  });
});
