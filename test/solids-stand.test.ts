import { describe, expect, it } from 'bun:test';
import { GroundHeights, LooseMade, LooseThings, PlanStops, PointedAt, Reach, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import type { Laid } from '../src/topology/arenas/arena-types';
import { GroveCorner } from '../src/topology/city/grove-corner';
import { HarbourBay } from '../src/topology/city/harbour-bay';
import { KingsCourt } from '../src/topology/city/kings-court';
import { PalaceCourt } from '../src/topology/city/palace-court';
import { ForestRoad } from '../src/topology/road/forest-road';
import { WendingCross } from '../src/topology/village/wending-cross';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena } from '../web/arenas/arena-types';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';

// The record of a place comes first, and the drawing is made from it (DR-756), in every place of solids there is.
class Standing {
  static readonly floors = [HarbourBay, PalaceCourt, KingsCourt, GroveCorner, WendingCross].flatMap(p =>
    p.kinds.map(kind => p.laid('one', kind))).concat(ForestRoad.laid('one'));
  // Over a knee and under a chin, in squares over the floor that is walked on; and how closely a face is looked over.
  private static readonly knee = 0.55;
  private static readonly chin = 1.45;
  private static readonly each = 0.12;
  // The squares where somebody's middle can be come to, and a solid is at the height of their body: none should be.
  static through({ plan, start, spawns, storeyed }: Laid): string[] {
    const { of, at: [left, top] } = storeyed!.solids!, { solids: { floats, order, stairs } } = SolidPlaces.of(of)!;
    const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 0.84), far = reach.from(start);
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

// How many squares of each of the older places are still gone through: theirs to mend, and never more (OR-14428).
const owed: Readonly<Record<string, number>> = { 'harbour-bay': 4, 'palace-court': 9, 'palace-court-terrace': 8,
  'kings-court': 52, 'kings-court-gardens': 10, 'grove-corner': 44, 'grove-terrace': 12, 'grove-spring': 17 };

describe('what stands in a place of solids', () => {
  for (const laid of Standing.floors) {
    it(`is gone through by nobody, or by no more than is owed: ${laid.kind}`, () => {
      const through = Standing.through(laid), least = owed[laid.kind] ?? 0;
      expect(through.length > least ? through : []).toEqual([]);
    });
  }
  it('can be pointed at, each thing of its record by its own name, and seen from one\'s own eyes', () => {
    const lost = Standing.floors.flatMap(laid => {
      const play = new ArenaPlay(ArenaSheets.sheet(laid) as unknown as Arena, new ArenaPerson());
      return laid.plan.fixtures.filter(f => {
        const name = PointedAt.named(laid.plan, f), at = play.pointed.find(p => p.name === name);
        if (!at) { return true; }
        const [x, y, w, h] = at.at, to = [x + w / 2, y + h / 2] as const;
        // From a square above its middle, straight down on it: nothing else of the record is over a thing.
        return play.before([to[0], to[1], 4], [0, 0, -1]) === undefined;
      }).map(f => `${laid.kind} ${PointedAt.named(laid.plan, f)}`);
    });
    expect(lost).toEqual([]);
  });
  it('is moved by a blow as in the hall, where it is of a kind that is loose there', () => {
    for (const laid of Standing.floors) {
      const sheet = ArenaSheets.sheet(laid) as unknown as Arena, { loose } = new ArenaPlay(sheet, new ArenaPerson());
      const kinds = laid.plan.fixtures.filter(f => LooseMade.of[f.kind]), by = { hp: 9, ac: 12, hit: 5, die: 8,
        plus: 3 };
      expect([laid.kind, loose.all.length]).toEqual([laid.kind, kinds.length]);
      const [one] = loose.all;
      if (!one) { continue; }
      const at = [...one.at], name = one.name;
      expect(loose.struck([one.at[0] - 0.7, one.at[1]], 0, by)).toBe(true);
      expect(loose.all.find(t => t.name === name)?.at ?? [0, 0]).not.toEqual(at);
    }
  });
});
