import type { Box, Point } from './plan-types';
import type { Structure, StructureWay } from './structure-types';

// A building told by itself, and where its corner is in the frame of the one that it is built on to, which may be
// north or west of that one's own. ways: how one goes from the one to the other, told in that same frame.
export interface StructureWing { record: Structure; at: Point; ways: readonly StructureWay[] }
type Line = readonly Point[];

// Buildings that stand on one ground, told apart and put together as one record. Nothing of the first is moved by what
// is built on to it: a place in it is told from its own corner, and how far that now is from the corner of the whole
// is the record's from.
export class StructureJoined {
  static of(main: Structure, wings: readonly StructureWing[]): Structure {
    const [ox, oy] = main.from ?? [0, 0];
    const boxes = [[-ox, -oy, ...main.size] as const, ...wings.map(w => [...w.at, ...w.record.size] as const)];
    const [left, top] = this.furthest(boxes.map(([x, y]) => [x, y])), from: Point = [-left, -top];
    const [right, foot] = this.furthest(boxes.map(([x, y, w, h]) => [-x - w, -y - h]));
    const whole = this.moved(main, [from[0] - ox, from[1] - oy]);
    return wings.reduce<Structure>((all, { record, at, ways }) => {
      const wing = this.moved(record, this.point(at, from));
      return { ...all, rooms: [...all.rooms, ...wing.rooms],
        ways: [...all.ways, ...wing.ways, ...this.moved({ ...record, ways }, from).ways],
        marks: [...all.marks, ...wing.marks], fixtures: [...all.fixtures, ...wing.fixtures],
        ...(all.spans ?? wing.spans) && { spans: [...all.spans ?? [], ...wing.spans ?? []] },
        ...(all.masses ?? wing.masses) && { masses: [...all.masses ?? [], ...wing.masses ?? []] },
        ...(all.storeys ?? wing.storeys) && { storeys: all.storeys ?? wing.storeys! },
        ...(all.views ?? wing.views) && { views: [...all.views ?? [], ...wing.views ?? []] },
        ...(all.trees ?? wing.trees) && { trees: [...all.trees ?? [], ...wing.trees ?? []] } };
    }, { ...whole, from, size: [-right - left, -foot - top] });
  }
  // The least of some points each way.
  private static furthest(points: readonly Point[]): Point {
    return points.reduce(([a, b], [x, y]) => [Math.min(a, x), Math.min(b, y)]);
  }
  static point([x, y]: Point, [dx, dy]: Point): Point { return [x + dx, y + dy]; }
  static box([x, y, w, h]: Box, [dx, dy]: Point): Box { return [x + dx, y + dy, w, h]; }
  static line(line: Line, by: Point): Point[] { return line.map(p => StructureJoined.point(p, by)); }
  private static lines(lines: readonly Line[], by: Point): Point[][] { return lines.map(l => this.line(l, by)); }
  // The same building, all of it so far along and so far down.
  private static moved(record: Structure, by: Point): Structure {
    const { rooms, ways, marks, fixtures, trees, spans, masses, views, tiers, breaches, yards } = record;
    return { ...record,
      rooms: rooms.map(r => ({ ...r, outline: this.line(r.outline, by), ...r.hole && { hole: this.line(r.hole, by) },
        ...r.piers && { piers: this.lines(r.piers, by) }, ...r.wells && { wells: this.lines(r.wells, by) } })),
      ways: ways.map(w => ({ ...w, mouth: this.lines(w.mouth, by) })),
      marks: marks.map(m => ({ ...m, at: this.line(m.at, by) })),
      fixtures: fixtures.map(f => ({ ...f, at: this.box(f.at, by) })),
      ...trees && { trees: trees.map(t => ({ ...t, at: this.point(t.at, by) })) },
      ...spans && { spans: spans.map(s => ({ ...s, from: this.point(s.from, by), to: this.point(s.to, by),
        ...s.roof && { roof: { ...s.roof, from: this.point(s.roof.from, by), to: this.point(s.roof.to, by) } } })) },
      ...masses && { masses: masses.map(m => ({ ...m, outline: this.line(m.outline, by),
        ...m.doors && { doors: m.doors.map(d => ({ ...d, at: this.point(d.at, by) })) } })) },
      ...views && { views: views.map(v => ({ ...v, at: this.point(v.at, by) })) },
      ...tiers && { tiers: tiers.map(t => ({ ...t, outline: this.line(t.outline, by) })) },
      ...breaches && { breaches: this.lines(breaches, by) },
      ...yards && { yards: yards.map(y => ({ ...y, outline: this.line(y.outline, by) })) } };
  }
}
