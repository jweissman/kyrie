import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What the world moves by itself is no part of the story when it moves during an act (LedAgain, OR-11776): a great
// mirror cranked to and fro was led to seventeen times running, a garden somewhere browner by the watch and the
// company's own dose of light each a new figure every time.
const hall = `
  Place hall "the hall" is room.
  Place porch "the porch" is room.
  Passage arch "the arch" is arch between hall and porch.
  Company party "You" of 1 at porch.
  Measure green(place). Initially Set green(porch) to 900.
  Rule browns when green(porch) > 0 { Decrease green(porch) by 1. }
  Thing mirror "the great mirror" at hall {
    State north "It throws its light north.". State south "It throws its light south.". State low "It throws it low.".
    Change north_south "Crank it round to the south" from north to south.
    Change north_low "Crank it round low" from north to low.
    Change south_north "Crank it round to the north" from south to north.
    Change south_low "Crank it down low" from south to low.
    Change low_north "Crank it up to the north" from low to north.
    Change low_south "Crank it up to the south" from low to south.
  }
  Goal false.`;
describe('a lever that goes to and fro', () => {
  it('is led to while each of its settings is new, and then left be', async () => {
    const t = await Tiny.start(hall, { horizon: ['probing'], unread: true });
    await t.perform('go(t__arch,t__hall)');
    const green = () => t.journey.campaign.world.number({ kind: 'call', name: 't__green', args: ['t__porch'] });
    let cranked = 0;
    const was = green();
    for (let i = 0; i < 14; i++) {
      const lead = t.glance.acts[0];
      if (!/mirror_/.test(lead?.command ?? '')) { break; }
      cranked++; await t.perform(lead!.command!);
    }
    expect(cranked).toBeLessThanOrEqual(5);
    expect(green()).toBe(was - cranked);
  }, 30000);
});
