import type { Laid } from '../arenas/arena-types';
import { GreatWardPlan } from './great-ward-plan';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// The great ward of Dun Rierdan (GreatWardPlan): what everybody comes to who goes down from the king, or up from the
// water; and the landing of the Law Steps over it. Of solids (web/solids).
export class GreatWard {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'great-ward': { floor: 0, name: 'The Great Ward',
      asks: 'North, the Law Steps; south, Playhouse Row; east, the Great Market.',
      start: [108, 98], theme: 'palace', stands: [{ id: 'by_the_dry_fountain', at: [108, 94], facing: 3 },
        { id: 'in_the_market', at: [170, 128], facing: 1 }, { id: 'on_the_bridge', at: [17, 81], facing: 0 },
        { id: 'at_the_sparrow', at: [45, 70], facing: 1 }, { id: 'on_the_row', at: [108, 150], facing: 3 }],
      own: { thing: 'the dry fountain', who: 'the seven who sit round it' } },
    'great-ward-steps': { floor: 1, name: 'The Law Steps', asks: 'The whole city lies under them.',
      start: [108, 5], theme: 'palace', own: { thing: 'the landing where all are stopped',
        who: 'the clerk of the Steps' } } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const { size, storey, steps, landing } = GreatWardPlan, ward = new Ward(size, { 0: 'paving' }, storey);
    ward.level(0, ['ward', 'the ward'], GreatWardPlan.ground()).level(1, ['landing', 'the landing'], [landing, steps])
      .stair('law_steps', 1, steps, 1);
    ward.end(1, [104, 1, 8, 1], 'to_court').end(0, [101, 182, 14, 1], 'wharf').end(0, [216, 76, 1, 8], 'river_gate');
    return new WardFloors({ ...ward.record({ id: 'great-ward', principle: 'every street comes to the ring',
      land: 'under',
      theme: 'palace' }), masses: [] }, this.floors);
  }
  // What opens about whoever goes into it or stands close behind it.
  private static over(): NonNullable<NonNullable<Laid['storeyed']>['masses']> {
    const { houses, hall, lots } = GreatWardPlan, all = [...houses.map(h => h.at), hall, ...lots.call(GreatWardPlan)
      .filter(([, , w, h]) => w > 2 && h > 2)];
    return all.map((at, i) => ({ id: `roof_${i + 1}`, outline: Ward.box(at), from: 3, to: 8, roof: 'flat',
      stuff: 'stone' }));
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid, high = kind !== 'great-ward';
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'great-ward', at: [0, 0], across: high ? 64 : 34,
      ahead: high ? -16 : 3, seen: [-8, -12, 234, 206], opens: 5.6, over: this.over() } } };
  }
}
