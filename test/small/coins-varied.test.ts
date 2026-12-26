import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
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
  it('lies no way twice in one deep while there is another, nor stands one device in two of its rooms (OR-11896)', () => {
    let coined = 0, devices = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 10; n++) {
        const key = `told${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
        const plan = DeepPacing.plan(purpose, DeepLayouts.make(purpose, 'w8', key), key);
        const dealt = [...DeepRooms.dealt(plan, { key, purpose }).values()];
        const lying = dealt.flatMap(d => d.hoard ? [d.hoard[0]] : []), seen = dealt.flatMap(d => d.device?.seen ?? []);
        coined += lying.length; devices += seen.length;
        expect([key, new Set(lying).size]).toEqual([key, Math.min(lying.length, DeepRooms.hoards.length)]);
        expect([key, new Set(seen).size]).toEqual([key, seen.length]);
      }
    }
    expect(coined).toBeGreaterThan(100);
    expect(devices).toBeGreaterThan(20);
  });
});
