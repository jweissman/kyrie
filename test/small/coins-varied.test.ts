import { describe, expect, it } from 'bun:test';
import { DeepRooms } from '../../src/world/deep/deep-rooms';

// The coin left in a ruin's rooms is found as each room left it (a cracked pot, a crack in the flags, a burst
// strongbox), not as one purse rotted through in nearly every room of one barrow (the play-structure investigation's
// PT-15). The Kyr the deep's rooms are written with, for the rooms of one ruin, each with coin in it (OR-7494: kite
// had drawn a whole country, and read its ruins' rooms).
const rooms = ['barrow__hall', 'barrow__passage', 'barrow__crypt', 'barrow__shrine', 'barrow__well', 'barrow__store',
  'barrow__ossuary', 'barrow__stair', 'barrow__cell', 'barrow__gallery'];
describe('coin left in a ruin', () => {
  it('lies as each room left it', () => {
    const lying = rooms.map(room => {
      const kyr = DeepRooms.coins(room, 6).join('\n');
      expect(kyr).toContain(`Thing ${room}_coins `);
      return /State lying "((?:[^"\\]|\\.)*)"/.exec(kyr)?.[1];
    });
    expect(lying.filter(Boolean).length).toBe(rooms.length);
    expect(new Set(lying).size).toBeGreaterThan(3);
  });
});
