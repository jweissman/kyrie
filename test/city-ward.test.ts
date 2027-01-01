import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanChecks, PlanStops, Reach, StoreysStand, StructureWalked, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { BridgeWard } from '../src/topology/city/bridge-ward';

// The city built upward on the grid (OR-14312): five floors over the same squares.
describe('a ward of the city', () => {
  const record = BridgeWard.record(), floors = BridgeWard.kinds.map(kind => BridgeWard.laid('one', kind));
  it('has every floor true, and each of them carried by something', () => {
    const wrong = floors.flatMap(({ kind, plan }) => PlanChecks.wrong(plan).map(what => `${kind}: ${what}`));
    expect([...StructureWalked.wrong(record), ...StoreysStand.wrong(record), ...wrong]).toEqual([]);
  });
  it('is gone through on foot, from every floor to every other, and everywhere on it can be come to', () => {
    const met = new Map(floors.map(({ kind, plan, start, spawns }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      expect([kind, Reach.lost(reach.fits, far), spawns.filter(s => !(far[reach.point(s.at)]! >= 0))])
        .toEqual([kind, 0, []]);
      return [kind, spawns.flatMap(s => s.to ? [s.to.arena] : [])] as const;
    }));
    const seen = new Set([floors[0]!.kind]);
    for (const kind of seen) { for (const to of met.get(kind) ?? []) { seen.add(to); } }
    expect([...seen].sort()).toEqual([...BridgeWard.kinds].sort());
  });
  it('has its walks cross at different heights in three places or more, and nothing is carried by nothing there', () => {
    const on = (kind: string, [x, y]: Point): boolean => {
      const { plan } = floors.find(f => f.kind === kind)!;
      return plan.rooms.some(r => r.squares.includes(Math.floor(y) * plan.width + Math.floor(x)));
    };
    const over = (at: Point): number => BridgeWard.kinds.filter(kind => on(kind, at)).length;
    for (const at of [[12, 15], [12, 29], [12, 4], [52, 15], [29, 29], [29, 14], [29, 4], [48, 43]] as const) {
      expect([at, over(at) >= 2]).toEqual([at, true]);
    }
    expect(ArenaSheets.sheet(floors[0]!).spawns.length).toBe(10);
  });
});
