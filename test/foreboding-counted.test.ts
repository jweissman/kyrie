import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { QuantityForebode } from '../scripts/quantity/forebode';
import type { Dungeon } from '../scripts/quantity/dungeon';

// The world gate had read every band of the deep as unwarned the day its sound came to be told by one line, beside the
// way and naming no band (OR-13628).
const world = `
  Place stair "the stair" is room underground.
  Place court "the forecourt" is room underground.
  Passage way_in "the way in" is tunnel between stair and court.
  Person dead "the dead of the mound" at court { Role "the restless dead". Species zombie. Numbers 3. Level 1. Temperament savage. Lair court. }
  Company party "You" of 1 at stair.
  Initially Assert drawable(dead).
  Initially Assert gives(dead, snd_cold_breath).
  Observe dead_spoor_court_stair at stair by sight when able(dead) "The marks of feet that drag go in.".
  Goal false.`;
describe('a band that falls on whoever comes in', () => {
  it('is counted by the world gate, sound and spoor, and found out where one of them is wanting', async () => {
    const read = async (kyr: string) => QuantityForebode.read(
      (await Tiny.start(kyr, { horizon: ['inhabitants', 'canon'] })).campaign, { entry: 't__court' } as Dungeon);
    expect(await read(world)).toEqual({ bands: ['t__dead'], unsigned: [] });
    expect((await read(world.replace(/^.*Observe dead_spoor.*$/m, ''))).unsigned).toEqual(['t__dead']);
    // With no sound written for it, it gives off its own (BandSounds).
    expect((await read(world.replace(/Initially Assert gives.*$/m, ''))).unsigned).toEqual([]);
  });
});
