import type { Point, Side, Structure, StructureRoom, StructureSpan } from 'kyr-cartographer';

// A whole building with its left for its right.
export class StructureTurned {
  private constructor(private readonly across: number) {}
  static of({ rooms, ways, marks, fixtures, spans = [], ...told }: Structure): Structure {
    const by = new StructureTurned(told.size[0]);
    return { ...told, spans: spans.map(s => by.span(s)), rooms: rooms.map(r => by.room(r)),
      marks: marks.map(m => ({ ...m, at: by.line(m.at) })),
      ways: ways.map(w => ({ ...w, mouth: w.mouth.map(m => by.line(m)),
        ...w.down !== undefined && { down: StructureTurned.side(w.down) } })),
      fixtures: fixtures.map(({ at: [x, y, w, h], facing, ...f }) =>
        ({ ...f, at: [by.across - x - w, y, w, h], facing: StructureTurned.side(facing) })) };
  }
  private static side(side: Side): Side { return side % 2 ? side : 2 - side as Side; }
  private point([x, y]: Point): Point { return [this.across - x, y]; }
  private line(line: readonly Point[]): Point[] { return line.map(p => this.point(p)).reverse(); }
  private room({ outline, hole, wells, piers, ...room }: StructureRoom): StructureRoom {
    return { ...room, outline: this.line(outline), ...hole && { hole: this.line(hole) },
      ...wells && { wells: wells.map(l => this.line(l)) }, ...piers && { piers: piers.map(l => this.line(l)) } };
  }
  private span({ from, to, roof, ...span }: StructureSpan): StructureSpan {
    const { across } = this;
    return { ...span, from: this.point(to), to: this.point(from), ...roof && { roof: { ...roof,
      from: [across - roof.to[0], roof.from[1]], to: [across - roof.from[0], roof.to[1]] } } };
  }
}
