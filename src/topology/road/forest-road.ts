import { GroundHeights, type GroundTold, type Point, type StructureFixture } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { Squares, type Rect } from '../city/squares';
import { Ward } from '../city/ward';
import { WardFloors, type WardFloor } from '../city/ward-floors';
import { ForestGround } from './forest-ground';
import { ForestPlan, type Trunk } from './forest-plan';

// The road through the forest as it is walked (DR-757, OR-14429): one long place, over ground that rises and falls. Of
// solids (web/solids).
export class ForestRoad {
  static readonly kind = 'forest-road';
  private static readonly floors: Readonly<Record<string, WardFloor>> = { [this.kind]: { floor: 0,
    name: 'The forest road', asks: 'East, through the trees, to Dun Rierdan.', start: [5, 35], theme: 'palace',
    own: { thing: 'the three old beeches', who: 'the white hart' } } };
  private static made?: { ward: WardFloors; ground: GroundTold };
  private static squares(): Rect[] {
    const [wide, tall] = ForestPlan.size, out: Rect[] = [];
    for (let y = 1; y < tall - 1; y++) {
      for (let x = 1; x < wide - 1; x++) { if (ForestPlan.walked(x + 0.5, y + 0.5)) { out.push([x, y, 1, 1]); } }
    }
    return new Squares(ForestPlan.size, out).rects();
  }
  // How high a tree's trunk is before its boughs, by its kind.
  static readonly tall: Readonly<Record<Trunk[3], number>> = { oak: 3.2, beech: 7, pine: 10, thorn: 1.4 };
  static trees(): Omit<StructureFixture, 'room'>[] {
    return ForestPlan.trunks.map(([x, y, thick, kind], i) => {
      const half = thick * 0.9 + 0.1;
      return { id: `${kind}_${i + 1}`, kind: 'oldtree', at: [x - half, y - half, 2 * half, 2 * half], facing: 1,
        high: this.tall[kind] };
    });
  }
  private static laying(): { ward: WardFloors; ground: GroundTold } {
    const ward = new Ward(ForestPlan.size, { 0: 'paving' });
    ward.level(0, ['road', 'the road'], this.squares()).lays(0, ...this.trees());
    ward.end(0, [1, 33, 1, 4], 'to_the_village').end(0, [418, 33, 1, 4], 'to_the_city');
    return { ward: new WardFloors({ ...ward.record({ id: this.kind, principle: 'five countries on one road', land: 'under',
      theme: 'palace' }), masses: [] }, this.floors),
      ground: GroundHeights.told(ForestPlan.size, ForestGround.height.bind(ForestGround)) };
  }
  static laid(key: string): Laid {
    const { ward, ground } = this.made ??= this.laying(), laid = ward.laid(key, this.kind), [wide, tall] = ForestPlan.size;
    const at: Point = [0, 0];
    return { ...laid, storeyed: { ...laid.storeyed!, masses: [], ground, solids: { of: this.kind, at, across: 36, ahead: 2,
      seen: [-16, -18, wide + 32, tall + 32] } } };
  }
}
