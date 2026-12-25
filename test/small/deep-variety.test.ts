import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPlans } from '../../src/world/deep/deep-plan';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { Parties } from '../../src/world/parties';

// No level of a deep is the same room twice (OR-11178, OR-11179; the owner, 24 December: "there's no POIs to interact
// with … it doesn't seem to really have clear levels"). Over these 160 deeps the same kind had been met twice on its
// level 430 times, under another adjective ("the beloved ghouls", "the nimble ghouls"), with kinds of its habitat
// unmet; and 43 levels said one room's scene twice. Generator functions; no world assembled.
const plans = DeepPurposes.order.flatMap(art => Array.from({ length: 40 }, (_, n) => {
  const key = `world${n}:s1_ud:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
  return DeepPlans.of({ purpose, layout: DeepLayouts.make(purpose, 's1_ud', key), key }, { waves: 2, below: true });
}));
describe('a level of a deep', () => {
  it('holds no kind of creature twice, whatever it is called', () => {
    for (const { layout, content } of plans) {
      for (const level of layout.levels) {
        const met = content.filter(c => c.room.level === level.index)
          .flatMap(c => [c.dwellers?.group, c.dwellers?.beside?.group])
          .flatMap(g => g?.species ? [Parties.kind(g)] : []);
        expect([level.id, met.filter((k, i) => met.indexOf(k) !== i)]).toEqual([level.id, []]);
      }
    }
  });
  it('says no scene twice while its rooms have another', () => {
    for (const { purpose, layout } of plans) {
      for (const { id, rooms } of layout.levels) {
        for (const role of new Set(rooms.map(r => r.role))) {
          const of = rooms.filter(r => r.role === role), scenes = purpose.roles[role]!.scenes.length;
          expect([id, role, new Set(of.map(r => r.scene)).size]).toEqual([id, role, Math.min(of.length, scenes)]);
        }
      }
    }
  });
});
