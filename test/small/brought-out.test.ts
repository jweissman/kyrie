import { describe, expect, it } from 'bun:test';
import { WorldStage } from '../../web/reader/stage/world-stage';
import { Tiny } from '../support/tiny';

// Brought into open country by an act that tells of it, a company is shown the place and what was told of its coming,
// and not the map, on which no words are (OR-14034). By a way it is the map's, as ever.
const shaft = `
  Place field "Field" is wilderness.
  Place hill "the side of the hill" is room within field outdoors.
  Place tomb "the tomb" is site within field.
  Place boat "the room of the boat" is room within tomb underground.
  Passage door "the door in the hill" is path between boat and hill.
  Company party "You" of 1 at boat.
  Action climb "Climb the air-shaft" at boat {
    Requires true. Time 20 minutes.
    On success { Retract at(party, boat). Assert at(party, hill). }
    Result "Then there is wind on your face.".
  }
  Goal false.`;
describe('a company come out into open country', () => {
  it('is told how, where an act of its own words brought it, and is on its map by a way', async () => {
    const by = async (act: string) => {
      const t = await Tiny.start(shaft, { horizon: [], seed: 'shaft' });
      await t.perform(t.glance.acts.find(a => a.command?.startsWith(act))!.command!);
      expect(t.where()).toBe('t__hill');
      return WorldStage.brought({ leaf: t.leaf });
    };
    expect(await by('t__climb(')).toBe(true);
    expect(await by('go(')).toBe(false);
  });
});
