import { GroundHeights, LooseThings, PlanStops, type Point, Reach } from 'kyr-cartographer';
import type { Laid } from '../../src/topology/arenas/arena-types';
import { SolidPlaces } from '../../web/solids/solid-places';
import { Solids } from '../../web/solids/solids';

// What stands in a place of solids, and where whoever walks there would go through it.
export class Standing {
  // Over a knee and under a chin, in squares over the floor that is walked on; and how closely a face is looked over.
  private static readonly knee = 0.55;
  private static readonly chin = 1.45;
  private static readonly each = 0.12;
  // The squares where somebody's middle can be come to, and a solid is at the height of their body: none should be.
  static through({ plan, start, spawns, stops, storeyed }: Laid): string[] {
    const { of, at: [left, top] } = storeyed!.solids!, { solids: { floats, order, stairs } } = SolidPlaces.of(of)!;
    const { floor: bare } = LooseThings.apart(plan);
    const reach = new Reach(PlanStops.of(bare, stops ? { stops } : {}), 0.84), far = reach.from(start);
    const rises = storeyed!.ground && new GroundHeights(storeyed!.ground), out = new Set<string>();
    const floor = (at: Point): number => storeyed!.up! + (rises?.at(at) ?? 0);
    const climbs = [...stairs.map(s => s.at), ...spawns.map(({ at: [x, y] }) => [x - left - 1, y - top - 1, 2, 2])];
    const corner = (n: number): number[] => [...floats.subarray(order[n]! * Solids.wide, order[n]! * Solids.wide + 3)];
    for (let n = 0; n < order.length; n += 3) {
      const all = [corner(n), corner(n + 1), corner(n + 2)] as [number[], number[], number[]];
      const [p, q, r] = all.map(c => c[2]! - floor([c[0]! + left, c[1]! + top])) as [number, number, number];
      if (Math.max(p, q, r) < this.knee || Math.min(p, q, r) > this.chin) { continue; }
      for (const [x, y, z] of this.points(all)) {
        const over = z - floor([x + left, y + top]);
        if (over < this.knee || over > this.chin) { continue; }
        if (x + left < 0 || y + top < 0 || x + left >= plan.width || y + top >= plan.height) { continue; }
        if (far[reach.point([x + left, y + top])]! >= 0
          && !climbs.some(([l, t, w, h]) => x > l! - 0.5 && y > t! - 0.5 && x < l! + w! + 0.5 && y < t! + h! + 0.5)) {
          out.add(`${Math.floor(x + left)},${Math.floor(y + top)}`);
        }
      }
    }
    return [...out];
  }
  private static *points([a, b, c]: [number[], number[], number[]]): Generator<[number, number, number]> {
    const far = (p: number[], q: number[]): number => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
    const many = Math.max(1, Math.ceil(Math.max(far(a, b), far(b, c), far(c, a)) / this.each));
    for (let i = 0; i <= many; i++) {
      for (let j = 0; j <= many - i; j++) {
        yield [0, 1, 2].map(k => (a[k]! * i + b[k]! * j + c[k]! * (many - i - j)) / many) as [number, number, number];
      }
    }
  }
}
