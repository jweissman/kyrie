import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanChecks, PlanStops, Reach, StoreysStand, StructureWalked, type Point } from 'kyr-cartographer';
import { GateTown } from '../src/topology/city/gate-town';

// The lower town's gate, designed by hand (DR-718).
describe('the town under the gate', () => {
  const record = GateTown.record(), floors = GateTown.kinds.map(kind => GateTown.laid('one', kind));
  it('has every floor true, each carried by something, and nobody walking inside a wall', () => {
    const wrong = floors.flatMap(({ kind, plan }) => PlanChecks.wrong(plan).map(what => `${kind}: ${what}`));
    const within = floors.flatMap(({ kind, plan: { rooms, width }, storeyed }) => (record.masses ?? []).filter(m =>
      m.from <= storeyed!.up && m.to > storeyed!.up).flatMap(({ id, outline }) => {
      const [[x, y], , [r, b]] = outline as [Point, Point, Point];
      return rooms.some(room => room.squares.some(s => {
        const [i, j] = [s % width + 0.5, Math.floor(s / width) + 0.5];
        return i > x && i < r && j > y && j < b;
      })) ? [`${kind} ${id}`] : [];
    }));
    expect([...StructureWalked.wrong(record), ...StoreysStand.wrong(record), ...wrong, ...within]).toEqual([]);
  });
  // Each floor may be in pieces: then one goes from the one to the other by another floor.
  it('is gone through on foot by its stairs, from the street to every end of it', () => {
    const reach = new Map(floors.map(({ kind, plan }) =>
      [kind, new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1)]));
    const seen = new Set(['gate-town']), todo = [floors[0]!].map(({ kind, start }) => ({ kind, at: start }));
    for (const { kind, at } of todo) {
      const own = reach.get(kind)!, far = own.from(at);
      for (const { id, at: spot, to } of floors.find(f => f.kind === kind)!.spawns) {
        if (seen.has(`${kind} ${id}`) || !(far[own.point(spot)]! >= 0)) { continue; }
        seen.add(`${kind} ${id}`);
        const there = to && floors.find(f => f.kind === to.arena)!.spawns.find(s => s.id === id)!;
        if (there) { todo.push({ kind: to.arena, at: there.at }); }
      }
    }
    expect(floors.flatMap(({ kind, spawns }) => spawns.map(s => `${kind} ${s.id}`)).filter(id => !seen.has(id)))
      .toEqual([]);
  });
  it('has two ways or more over one standing person, in three places', () => {
    const over = ([x, y]: Point, from: number): string[] => floors.filter(({ plan: { rooms, width } }, i) =>
      record.storeys!.find(s => s.up === floors[i]!.storeyed!.up)!.floor > from
      && rooms.some(r => r.squares.includes(Math.floor(y) * width + Math.floor(x)))).map(f => f.name);
    // At the spring; on the towpath, under the street and the corn house; in the tunnel; and under the Conduit.
    for (const [at, from] of [[[39, 32], -1], [[25, 42], -1], [[28, 20], -1], [[28, 32], 0]] as const) {
      expect([at, over(at, from).length >= 2]).toEqual([at, true]);
    }
  });
});
