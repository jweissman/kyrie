import { describe, expect, it } from 'bun:test';
import { StoryBuilding } from './support/story-building';
import type { Tiny } from './support/tiny';

// The tomb of a desert land, played (OR-13978): a hill with four sides, gone through by weight. Every stone in it hangs
// from a plate, and a jar of sand is what a way in costs.
class Queen {
  static readonly toHole = ['To the room of the two lions', "To the robbers' hole"];
  // The first stone raised, and a second jar carried as far as the little tomb.
  static async start(): Promise<Tiny> {
    const t = await StoryBuilding.start('queens-weight');
    await t.play("Into the queen's tomb", 'about the stones in the doors', ...this.toHole, 'Fill a burial jar',
      'To the room of the two lions', 'Set the jar on the dish');
    return t;
  }
  static async within(): Promise<Tiny> {
    const t = await this.start();
    await t.play("To the robbers' hole", 'Fill a burial jar', 'To the room of the two lions', 'To the painted gallery',
      'To the little tomb', 'Set the jar on the plate', 'To the painted gallery', "To the queen's room");
    return t;
  }
}

describe('the queen of the wells', () => {
  it('is gone through by weight, a jar of sand for each of its stones', async () => {
    const t = await StoryBuilding.start('queens-weight');
    await t.play("Into the queen's tomb", 'To the room of the two lions');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['hole', 'porch'], barred: ['gallery_way'] });
    await t.play("To the robbers' hole", 'Fill a burial jar', 'To the room of the two lions', 'Set the jar on the dish');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['gallery', 'hole', 'porch'], barred: [] });
    await t.play('To the painted gallery');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['lesser', 'lions'], barred: ['queen_way'] });
  }, 60000);
  it('lets whoever is within out by the way that the fifth of them could not take', async () => {
    const t = await Queen.within();
    await t.play('Read the scratches');
    expect(t.journey.latest).toContain('IT CANNOT BE DONE WITH THE CUB');
    await t.play('the gold cub in the dead man', 'To the room of the boat', 'Climb the air-shaft');
    expect(t.journey.latest).toContain('where you put it down');
    expect(t.where()).toEndWith('edge');
    await t.play("Into the queen's tomb", 'about the way up over the boat');
    expect(t.journey.latest).toContain('I would not have put it down either');
  }, 60000);
  it('shuts every stone on whoever runs with the gold face, and leaves the shaft', async () => {
    const t = await Queen.within();
    await t.play('Lift the gold face, and run');
    // Shut in with her, or out by a boot-heel: either way the stones are down, and there is a way to the old man.
    if (t.where()!.endsWith('__queen')) {
      expect(StoryBuilding.ways(t)).toEqual({ to: ['boat', 'larder'], barred: ['gallery_way', 'queen_way'] });
      await t.play('To the room of the boat', 'Climb the air-shaft');
      expect(t.journey.latest).toContain('looking up at the sky');
      await t.play("Into the queen's tomb");
    } else { await t.play('Show Idris Kell'); }
    await t.play('that it was quick');
    expect(t.journey.latest).toContain('But that was civil of you');
  }, 60000);
  it('says what the little holes are for, and takes no hurt from whoever stops them first', async () => {
    const t = await Queen.start();
    await t.play('To the painted gallery', 'To the little tomb');
    expect(t.journey.latest).toContain('at the height of a knee');
    await t.play('Stop the little holes');
    expect(t.journey.latest).toContain('SHE HOPES THAT YOU ARE NOT MUCH HURT');
    expect(t.campaign.readout.creatures.map(c => c.base.maxHp - c.state.hp)).toEqual([0, 0, 0]);
    expect(t.journey.offers('Push the lid')).toBeFalsy();
  }, 60000);
  it('keeps honey for its guests, and it is still good', async () => {
    const t = await Queen.within();
    await t.play("To the queen's larder", "the queen's honey", "To the queen's room", 'To the painted gallery',
      'To the room of the two lions', 'To the long way in', 'Out to', 'To the green', 'Give Nell');
    expect(t.journey.latest).toContain('a river in the room');
  }, 60000);
});
