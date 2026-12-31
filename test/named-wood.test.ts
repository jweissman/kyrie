import { describe, expect, it } from 'bun:test';
import { StoryBuilding } from './support/story-building';

// The temple of a wooded land, played (OR-13978): a wood with no wall in it higher than a knee, gone through by
// finding out the names of the dead whose trees stand at its gaps.
describe('the wood where a tree is planted for each of the dead', () => {
  it('is gone through by name, and opens to its own green wood', async () => {
    const t = await StoryBuilding.start('named-wood');
    await t.play('Into the wood');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['apples', 'thorns'], barred: [] });
    await t.play('about the leaves on the cradle', 'To the thorns');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['birches', 'yews'], barred: ['rowan_way'] });
    // A gap lets by whoever knows whose tree it is, and nobody else.
    expect(t.journey.offers('Say good day to the rowan')).toBe(false);
    await t.play('To the yews', 'Read the blade of the oar', 'To the thorns', 'Say good day to the rowan');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['birches', 'stones', 'yews'], barred: [] });
    await t.play('To the leaning stones', 'To the short grass', 'Look closely at the stump');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['stones'], barred: ['ash_way', 'holly_way'] });
    await t.play('To the leaning stones', 'To the thorns', 'To the birches', 'To the apple trees', 'To the keeper',
      'why the wood has grown shut', 'about the felled ash', 'whether the ash can grow', 'To the apple trees', 'To the birches',
      'Out to the edge', 'To the green', 'about the pot on the windowsill', 'To the edge of the wild', 'Into the wood', 'Put the pencil', 'that you have seen the stump', 'for a green shoot', 'To the thorns', 'To the leaning stones',
      'To the short grass', 'Bind the green shoot', 'To the old tree', 'Plant the walnut');
    expect(t.journey.latest).toContain('lies on him like a hand');
    await t.play('To the short grass', 'To the leaning stones', 'To the thorns', 'To the birches', 'Out to the edge',
      'To the green', 'about the walnut');
    expect(t.journey.latest).toContain('There will be no living with him');
  }, 60000);
  it('lets by the other way whoever has read whose tree the holly is, and asks no more of them', async () => {
    const t = await StoryBuilding.start('named-wood');
    await t.play('Into the wood', 'To the apple trees');
    expect(t.journey.offers('Say good day to the holly')).toBe(false);
    await t.play('To the keeper', 'Read the planting book', 'To the apple trees', 'good day to the holly', 'To the short grass');
    expect(t.journey.offers('Cut a way in')).toBe(false);
    await t.play('Look closely at the stump');
    expect(t.journey.offers('Cut a way in')).toBe(true);
  }, 60000);
});
