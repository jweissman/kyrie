import type { Box, FloorPlan } from './plan-types';

// Whether a plan is another with something added: every room, corridor, door and stair of the first stands on the
// second where it stood, and nothing in its rooms has moved, though a thing may be gone where a way has since been cut.
// Said in words where it is not so; every square is told from the corner that stays (FloorPlan.from).
export class PlanKept {
  private constructor(private readonly plan: FloorPlan) {}
  static moved(was: FloorPlan, now: FloorPlan): string[] {
    const a = new PlanKept(was), b = new PlanKept(now), all = new Set(b.told());
    const gone = [...a.told().filter(line => !all.has(line)), ...a.short(now)], had = new Set(a.things());
    const ids = new Set(was.rooms.map(r => r.id)), come = b.things(ids).filter(line => !had.has(line));
    return [...gone.map(line => `was ${line}`), ...come.map(line => `has come ${line}`)];
  }
  private told(): string[] {
    const { plan } = this;
    return [...plan.rooms.map(r => `${r.id} ${r.use} ${r.shape} ${this.box(r.at)} ${this.all(r.squares)}`),
      ...plan.ways.filter(w => w.open === undefined && !w.stopped).map(w => `${w.id} ${w.kind} ${this.all(w.squares)}`),
      ...plan.doors.map(d => `the door of ${d.way} ${d.kind} ${this.square(d.square)} ${d.side}`),
      ...plan.leaving.map(l => `${l.id} ${l.room} ${this.box(l.at)} ${l.side}`),
      ...plan.floor.flatMap((lying, s) => lying ? [`the floor ${this.square(s)} ${lying}`] : [])];
  }
  // The ways known only as far as they were drawn, that do not go on from there.
  private short(now: FloorPlan): string[] {
    const on = new PlanKept(now);
    return this.plan.ways.filter(w => w.open !== undefined).filter(w => {
      const all = new Set(now.ways.find(x => x.id === w.id)?.squares.map(s => on.square(s)));
      return !w.squares.every(s => all.has(this.square(s)));
    }).map(w => `${w.id}, going on`);
  }
  private things(rooms?: ReadonlySet<string>): string[] {
    return this.plan.fixtures.filter(f => !rooms || (f.room !== undefined && rooms.has(f.room)))
      .map(f => `a ${f.kind} in ${f.room} ${this.box(f.at)} ${f.facing}`);
  }
  private box([x, y, w, h]: Box): string { return `${x - this.plan.from[0]},${y - this.plan.from[1]},${w},${h}`; }
  private square(s: number): string {
    return `${s % this.plan.width - this.plan.from[0]},${Math.floor(s / this.plan.width) - this.plan.from[1]}`;
  }
  private all(squares: readonly number[]): string { return squares.map(s => this.square(s)).join(' '); }
}
