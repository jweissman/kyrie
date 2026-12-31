import { describe, expect, it } from 'bun:test';
import { StructurePlan, type Structure, type StructureRoom } from 'kyr-cartographer';
import { GreatStood } from './support/great-stood';

type Box = readonly [left: number, top: number, right: number, foot: number];

// A castle as a place is drawn from its patterns, stood up as the building it is (OR-13887): one wall about its wards,
// all that the household needs built against it, and at the head of the last ward the keep.
class Castles {
  static box({ outline }: StructureRoom): Box {
    return outline.reduce<Box>(([l, t, r, f], [x, y]) => [Math.min(l, x), Math.min(t, y), Math.max(r, x),
      Math.max(f, y)], [Infinity, Infinity, -Infinity, -Infinity]);
  }
  static named({ rooms }: Structure, name: RegExp): StructureRoom[] { return rooms.filter(r => name.test(r.name)); }
  private static wide(room: StructureRoom): number {
    const [l, t, r, f] = this.box(room);
    return (r - l) * (f - t);
  }
  // The ward that the keep is at the head of: the broadest of them.
  static ward(castle: Structure): StructureRoom {
    return this.named(castle, /ward$/).reduce((a, b) => this.wide(b) > this.wide(a) ? b : a);
  }
  // What is gone through to come to the keep.
  static plan(castle: Structure): string {
    const bridges = this.named(castle, /bridge$/).length;
    return `${this.named(castle, /ward$/).length} ward, ${bridges} bridge${this.named(castle, /wall-walk$/).length > 1
      ? ', walks before the gate' : ''}`;
  }
  // The rooms that a way goes to from one, and into nowhere else.
  static beside({ ways }: Structure, id: string): string[] {
    return ways.flatMap(w => w.a === id ? w.b ?? [] : w.b === id ? w.a : []);
  }
}

describe('a castle stood up from its rooms and what joins them', () => {
  const { stood, wrong } = GreatStood.all({ kind: 'castle', land: 'forest', principle: 'one wall', theme: 'dungeon' });
  it('has every room and every way, by two hundred keys, and no passage at all', () => {
    expect(wrong).toEqual([]);
    expect(stood.length).toBe(GreatStood.keys);
    expect(stood.flatMap(c => c.ways.filter(w => w.kind === 'passage').map(w => `${c.id} ${w.id}`))).toEqual([]);
  });
  it('has its ward for its broadest ground, with the keep at the head of it, away from the gate', () => {
    for (const castle of stood) {
      const ward = Castles.ward(castle), [, top, , foot] = Castles.box(ward);
      const [keep] = Castles.named(castle, /^the foot of the keep$/);
      const [gate] = Castles.named(castle, /^the (first )?gate$/);
      expect([castle.id, Castles.box(keep!)[3] <= top, Castles.box(gate!)[1] >= foot]).toEqual([castle.id, true, true]);
      // What is built against its wall is more than what is gone through to come to it.
      expect(Castles.beside(castle, ward.id).length).toBeGreaterThan(4);
    }
  });
  it('is come to in one of three ways, none of them so common that the rest are seldom met', () => {
    const plans = Map.groupBy(stood, c => Castles.plan(c));
    expect(plans.size).toBe(3);
    for (const all of plans.values()) { expect(all.length).toBeWithin(40, 100); }
  });
  it('has a way out that is watched, and another under the wall from the foot of its keep', () => {
    for (const castle of stood) {
      const name = new Map(castle.rooms.map(r => [r.id, r.name]));
      const out = castle.ways.filter(w => w.b === undefined).map(w => [w.kind, w.state, name.get(w.a)]);
      expect(out).toEqual([['gate', undefined, 'the green before the gate'], ['crawl', 'hidden', 'the foot of the keep']]);
    }
    // It goes down through the floor, and its plan says so.
    const { leaving } = StructurePlan.of(stood[0]!);
    expect(leaving.filter(l => l.goes === 'down').map(l => l.inside)).toEqual([true]);
  });
});
