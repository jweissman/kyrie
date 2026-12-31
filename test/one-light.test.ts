import { describe, expect, it } from 'bun:test';
import { Pursuit } from '../src/session/pursuit';
import { StoryBuilding } from './support/story-building';
import type { Tiny } from './support/tiny';

// The temple of a land of frost, played (OR-13978): a nave in a glacier, gone through by one light, which opens the
// doors of ice for whoever carries it, and which the lake in the nave will not bear.
class Light {
  static async start(): Promise<Tiny> {
    const t = await StoryBuilding.start('one-light');
    await t.play('Into the nave in the ice', 'who lies in the ice', 'about the red mitten', 'about the lantern');
    return t;
  }
  // The rows that each lead to one of its ends, and how many are gold.
  static fork(t: Tiny): [string[], number] {
    return [t.glance.acts.filter(a => a.why === 'ends').map(a => a.label).sort(), t.gold.length];
  }
  // By the long way round, which asks nothing of anybody.
  static async read(): Promise<Tiny> {
    const t = await this.start();
    await t.play('Take the lantern', 'To the nave', 'To the bread store', 'Hold the lantern to the old ice', 'To the six abbots',
      'To the choir', "To Brother Osk's room", 'read the page');
    return t;
  }
}

describe('the nave with one light', () => {
  it('is gone through by where the light is left', async () => {
    const t = await Light.start();
    await t.play('To the nave');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['boots', 'lake', 'stair', 'store'], barred: [] });
    await t.play('To the lake', 'To the choir');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['lake', 'tomb'], barred: ['study_door'] });
    await t.play('To the lake', 'To the nave', 'To the head of the stair', 'Take the lantern', 'To the nave');
    // Carried, it shuts the lake, and opens what was shut.
    expect(StoryBuilding.ways(t)).toEqual({ to: ['boots', 'stair', 'store'], barred: ['north_brink', 'south_brink'] });
    await t.play('To the room of the boots', 'To the round chamber');
    expect(t.journey.offers('Hang the lantern in the great window')).toBe(false);
    await t.play('To the room of the boots', 'To the nave', 'about the bear', 'To the room of the boots', 'To the round chamber',
      'Slide the fish', 'Hang the lantern in the great window', 'To the room of the boots', 'To the nave', 'To the lake', 'To the choir');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['lake', 'study', 'tomb'], barred: [] });
    await t.play("To Brother Osk's room", 'read the page');
    expect(t.journey.latest).toContain('so glad to be of use');
  }, 60000);
  it('has one light, which wakes one and no more', async () => {
    const t = await Light.read();
    await t.play('To the choir', 'Wake Marit Hale');
    expect(t.journey.latest).toContain('It does not fit me now');
    await t.play('what she remembers', 'To the nave', 'what he will do');
    expect(t.journey.latest).toContain('Do not tell me that you are sorry');
  }, 60000);
  // Its page read, waking her had stood in gold, and beside the old woman the keeping of it (OR-13863).
  it('is led to every use of it, and none of them is the page\'s own', async () => {
    const t = await Light.read();
    Pursuit.follow(t.campaign, 'tstory__choose');
    t.look();
    const { fork } = Light;
    expect(fork(t)).toEqual([['To the choir'], 0]);
    await t.play('To the choir');
    expect(fork(t)).toEqual([['To the six abbots', 'Wake Marit Hale with the light'], 0]);
    await t.play('To the six abbots', 'To the bread store', 'To the nave');
    expect(fork(t)).toEqual([['To the head of the stair', 'Wake Marit Hale with the light'], 0]);
    await t.play('the light will wake only one', 'To the head of the stair', 'the light will wake only one', 'Hang the lantern');
    expect(fork(t)).toEqual([['Talk to Sunniva Hale', 'To the nave'], 0]);
  }, 60000);
  it('or is left where it is, and nobody says that it was right', async () => {
    const t = await Light.read();
    await t.play('To the choir', 'To the six abbots', 'To the bread store', 'To the nave', 'the light will wake only one',
      'To the head of the stair', 'the light will wake only one', 'Hang the lantern', 'the light must stay');
    expect(t.journey.latest).toContain('She does not say anything else to you');
    expect(t.journey.offers('Wake Marit Hale')).toBe(false);
  }, 60000);
  it('or is lied about, as it was before', async () => {
    const t = await Light.read();
    await t.play('To the choir', 'To the six abbots', 'To the bread store', 'To the nave', 'To the head of the stair',
      'Hang the lantern', 'past reading');
    expect(t.journey.latest).toContain('You have a kind face. So had he.');
  }, 60000);
  it('costs whoever wakes the bear a bruise and the light, and never the way', async () => {
    const t = await Light.start();
    await t.play('Take the lantern', 'To the nave', 'To the room of the boots', 'To the round chamber');
    await t.play('Reach over the bear');
    expect(t.where()).toEndWith('__boots');
    await t.play('To the nave', 'To the head of the stair', 'Take the lantern');
  }, 60000);
});
