import { PointedAt, Pointing, StructurePlan, type Point, type Structure } from '../src/index';

// A hall with a pillar before a shelf at its back wall, a well in its floor, and a tree outside.
export class PointedHall {
  private static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly record: Structure = { id: 'hall', kind: 'hall', principle: 'one', land: 'forest', theme: 'dusk',
    made: 'built', size: [20, 16], wall: 1.4,
    rooms: [{ id: 'hall', name: 'the hall', was: 'plain', outline: this.box(4, 4, 12, 9), piers: [this.box(8, 6, 1, 1)],
      wells: [this.box(12, 9, 2, 2)] }], ways: [], marks: [],
    fixtures: [{ kind: 'shelf', room: 'hall', at: [8, 4, 1, 1], facing: 1 },
      { id: 'chest_of_hers', kind: 'chest', room: 'hall', at: [5, 11, 1, 1], facing: 1 },
      { kind: 'tree', at: [1, 1, 2, 2], facing: 1 }] };
  static readonly all = PointedAt.all(StructurePlan.of(this.record));
  static at(x: number, y: number): string | undefined { return Pointing.at(this.all, [x, y])?.name; }
}
