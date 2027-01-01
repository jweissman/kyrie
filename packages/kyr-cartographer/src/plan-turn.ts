import type { Box, FloorPlan, PlanShapes, PlanWay, Point, Side } from './plan-types';

// A plan turned a quarter round, as one turns a sheet in the hand: the same plan in all else, for a page that is taller
// than it is wide where the plan is wider than it is tall.
export class PlanTurn {
  private constructor(private readonly w: number, private readonly h: number) {}
  static of(plan: FloorPlan): FloorPlan { return new PlanTurn(plan.width, plan.height).turned(plan); }
  private square(s: number): number { return (s % this.w) * this.h + this.h - 1 - Math.floor(s / this.w); }
  private all(squares: readonly number[]): number[] { return squares.map(s => this.square(s)); }
  private box([x, y, w, h]: Box): Box { return [this.h - y - h, x, h, w]; }
  private side(d: Side): Side { return (d + 1) % 4 as Side; }
  private turned(plan: FloorPlan): FloorPlan {
    const { w, h } = this, floor = [...plan.floor];
    for (const [s, lying] of plan.floor.entries()) { floor[this.square(s)] = lying; }
    return { width: h, height: w, made: plan.made, floor, from: [h - plan.from[1], plan.from[0]],
      rooms: plan.rooms.map(r => ({ ...r, at: this.box(r.at), squares: this.all(r.squares), head: this.side(r.head),
        outline: this.line(r.outline), ...r.hole && { hole: this.line(r.hole) },
        ...r.piers && { piers: r.piers.map(line => this.line(line)) },
        ...r.wells && { wells: r.wells.map(line => this.line(line)) } })),
      ways: plan.ways.map(way => ({ ...way, squares: this.all(way.squares), over: this.all(way.over),
        ...way.open === undefined ? {} : { open: this.side(way.open) }, ...this.mouth(way),
        ...way.toward && { toward: [-way.toward[1], way.toward[0]] as const } })),
      doors: plan.doors.map(d => ({ ...d, square: this.square(d.square), side: this.side(d.side) })),
      leaving: plan.leaving.map(l => ({ ...l, at: this.box(l.at), side: this.side(l.side), ...this.mouth(l) })),
      fixtures: plan.fixtures.map(f => ({ ...f, at: this.box(f.at), facing: this.side(f.facing) })),
      ...plan.shapes && { shapes: this.shapes(plan.shapes) } };
  }
  private line(line: readonly Point[]): Point[] {
    return line.map(([x, y]): Point => [Math.round((this.h - y) * 100) / 100, x]);
  }
  private mouth({ mouth }: Pick<PlanWay, 'mouth'>): Pick<PlanWay, 'mouth'> {
    return mouth ? { mouth: mouth.map(line => this.line(line)) } : {};
  }
  private shapes({ tiers, marks, breaches, seen, windows, hangings, yards, ...shapes }: PlanShapes): PlanShapes {
    return { ...shapes, marks: marks.map(m => ({ ...m, at: this.line(m.at),
      ...m.lies === 'steps' && { tone: this.side((m.tone ?? 0) as Side) } })),
      ...tiers && { tiers: tiers.map(t => ({ ...t, outline: this.line(t.outline) })) },
      ...yards && { yards: yards.map(y => ({ ...y, outline: this.line(y.outline) })) },
      ...hangings && { hangings: hangings.map(h => ({ ...h, at: this.line([h.at])[0]!, side: this.side(h.side) })) },
      ...windows && { windows: windows.map(w => ({ ...w, at: this.line([w.at])[0]!, side: this.side(w.side) })) },
      ...seen && { seen: seen.map(({ at, side }) => ({ at: this.line([at])[0]!, side: this.side(side) })) },
      ...breaches && { breaches: breaches.map(line => this.line(line)) } };
  }
}
