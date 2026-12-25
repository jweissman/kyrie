import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing, type DeepContent } from '../../src/world/deep/deep-pacing';
import { DeepPlacement } from '../../src/world/deep/deep-placement';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// A room made to keep things of worth in keeps them (OR-11173; the owner, 24 December: "it's all kind of float-y and
// incoherent"): of 177 such rooms of 160 deeps, 38 had drawn a treasure room's guide and 70 held any thing, and the
// king's treasury under s0 was a trap and bare shelves. Generator functions; no world assembled.
const worth = (c: DeepContent): number => 100 * ((c.treasure?.items.length ?? 0) + (c.treasure?.stones?.length ?? 0))
  + (DeepPlacement.coined.has(c.guide) ? c.treasure?.coin ?? 0 : 0);
describe('a room its makers kept things of worth in', () => {
  it('holds what its level has most of, and no room of the level but a camp holds more', () => {
    let rooms = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 20; n++) {
        const key = `told${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
        const layout = DeepLayouts.make(purpose, 'w8', key), plan = DeepPacing.plan(purpose, layout, key);
        for (const c of plan.filter(x => purpose.roles[x.room.role]!.hoard && !x.special)) {
          rooms++;
          const others = plan.filter(x => x.room.level === c.room.level && !x.special
            && !purpose.roles[x.room.role]!.hoard);
          expect([c.room.id, worth(c) >= Math.max(...others.map(worth))]).toEqual([c.room.id, true]);
        }
      }
    }
    expect(rooms).toBeGreaterThan(70);
  });
  it('changes rooms with the level\'s fullest, so that the level holds what it held', () => {
    const room = (role: string) => ({ id: role, level: 0, role, x: 0, y: 0, name: role, scene: '', lit: false });
    const rooms: DeepContent[] = [{ room: room('passage'), guide: 'treasure', treasure: { items: ['a torc'], coin: 12 } },
      { room: room('treasury'), guide: 'trap', treasure: { items: [], coin: 3 } },
      { room: room('camp'), guide: 'special', special: true, treasure: { items: ['a', 'b'], coin: 9 } }];
    const was = rooms.reduce((t, c) => t + worth(c), 0);
    const [passage, treasury] = DeepPlacement.hoarded(rooms, new Set(['treasury']));
    expect([treasury!.guide, treasury!.treasure]).toEqual(['treasure', { items: ['a torc'], coin: 12 }]);
    expect([passage!.guide, passage!.treasure]).toEqual(['trap', { items: [], coin: 3 }]);
    expect(rooms.reduce((t, c) => t + worth(c), 0)).toBe(was);
  });
});
