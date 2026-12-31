import { describe, expect, it } from 'bun:test';
import { KnownWays } from '../src/presentation/known-ways';
import { Threshold } from '../src/presentation/threshold';
import { StoryBuilding } from './support/story-building';

// The temple of a mountain land, played (OR-13978): a forge that is gone through by working it. Its floor turns to its
// halls or to its shops, and a new bridge to the last hall is made by going round the shops in their order.
describe('the forge in the mountain', () => {
  it('is gone through by turning its floor, and by making the bridge that it lacks', async () => {
    const t = await StoryBuilding.start('smiths-beat');
    await t.play('Into the forge', 'about the forge', 'about coming back', 'To the turning floor');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['gate_hall', 'masters_hall', 'metal_store'],
      barred: ['bellows_way', 'casting_way', 'cooling_way', 'hammer_way', 'smiths_way'] });
    // Told by the scene, and not way by way (four of them, each with the fire in the way).
    expect(Threshold.barred(t.screen, new Set(), t.campaign)).toEqual([]);
    await t.play('To the metal store', 'a bar of bronze: Take', 'a sack of charcoal: Take', 'To the turning floor',
      'turn the floor to the shops');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['bellows_shop', 'casting_shop', 'cooling_shop', 'hammer_shop'],
      barred: ['gate_way', 'masters_way', 'smiths_way', 'store_way'] });
    // The way out is shut, and known: "You know of Fargrim, and of no way there from here" had been said of it.
    expect(KnownWays.shut(t.campaign, t.where()!, new Set(['t__edge']))).toContain('is shut now. The floor');
    // Nothing is poured until the fire is white, and nobody has to be fought for it.
    await t.play('To the casting shop');
    expect(t.journey.offers('Pour the bridge')).toBe(false);
    await t.play('To the turning floor', 'To the bellows shop', 'Tip the charcoal', 'To the turning floor',
      'turn the floor to the halls', 'To the gate hall', 'come to the bellows', 'To the turning floor',
      'turn the floor to the shops', 'To the bellows shop', 'with Bertil Ask', 'To the turning floor', 'To the casting shop',
      'Pour the bridge', 'To the turning floor', 'To the hammer shop', 'Hold the pins', 'To the turning floor',
      'To the cooling shop', 'set it with the crane', 'To the turning floor', 'turn the floor to the halls');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['gate_hall', 'masters_hall', 'metal_store', 'smiths_hall'],
      barred: ['bellows_way', 'casting_way', 'cooling_way', 'hammer_way'] });
    await t.play("To the smiths' hall", 'Look at the seven', 'Show Bertil Ask the last peg');
    expect(t.journey.latest).toContain('He thought that I would come back tall');
    await t.play('To the turning floor', 'To the gate hall', 'Out to the edge', 'To the green', 'about the hammer in the mountain');
    expect(t.journey.latest).toContain('I slept through');
  }, 60000);
});
