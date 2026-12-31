import { Furnisher } from './furnisher';
import { Ground } from './ground';
import { PlanSolids, type Solid } from './plan-solids';
import type { FloorPlan, PlanFixture, PlanRoom, Point } from './plan-types';
import { PlanWalls } from './plan-walls';
import type { UseBook } from './use-book';

// What must hold of a plan as a place somebody built and lived in, said in words where it does not: one wall about it
// all, nothing standing in that wall or in a doorway, no two doors touching, and each thing where it would be of use.
// PlanChecks says whether it can be walked. Of a building told as a record it is the record that says where a door goes
// through the wall and which way an altar is turned.
export class PlanBuilt {
  // A wall that steps by less than this is a join badly made, and rock no thicker than this is no wall.
  private static readonly step = 0.18;
  private readonly ground: Ground;
  private readonly wrong: string[] = [];
  private constructor(private readonly plan: FloorPlan, private readonly book: UseBook) {
    this.ground = new Ground(plan.width, plan.height);
  }
  static wrong(plan: FloorPlan, book: UseBook): string[] {
    const built = new PlanBuilt(plan, book), solids = PlanSolids.of(plan);
    built.walls(PlanWalls.of(plan));
    for (const room of plan.rooms) {
      built.standing(room, solids.filter(s => s.room === room.id && s.kind !== 'web'));
      if (!plan.shapes) { built.doors(room); }
      built.use(room, plan.fixtures.filter(f => f.room === room.id));
    }
    return built.wrong;
  }
  private say(holds: boolean, otherwise: string): void { if (!holds) { this.wrong.push(otherwise); } }
  private walls(shapes: readonly (readonly Point[])[]): void {
    // A way that water made goes round the inside of a corner.
    const { plan, ground } = this, open = new Set([...plan.rooms.flatMap(r => r.squares),
      ...plan.made === 'cave' || plan.shapes ? [] : plan.ways.flatMap(w => w.squares),
      ...plan.shapes ? [] : plan.leaving.flatMap(l => ground.squares(l.at))]);
    for (const s of open) {
      this.say(PlanWalls.open(shapes, ground.x(s) + 0.5, ground.y(s) + 0.5), `The wall leaves out the floor at ${s}`);
    }
    const lines = new Map(plan.rooms.map(r => [r.id, PlanWalls.line(r)]));
    for (const { id, room, ends } of PlanWalls.mouths(plan)) {
      this.say(ends[0] !== ends[1] && ends.every(([x, y]) => PlanWalls.holds(lines.get(room)!, x, y)), `There is rock in the mouth of ${id} in ${room}`);
    }
    if (plan.made !== 'cave') { for (const i of [0, 1] as const) { this.steps(shapes, i); } }
  }
  // Two straight walls side by side, and nearer than any two that were meant.
  private steps(shapes: readonly (readonly Point[])[], i: 0 | 1): void {
    const runs = shapes.flatMap(line => line.flatMap((p, n) => {
      const q = line[(n + 1) % line.length]!, a = p[1 - i]!, b = q[1 - i]!, [low, high] = a < b ? [a, b] : [b, a];
      return p[i] === q[i] && high - low > 0.5 ? [{ at: p[i], low, high }] : [];
    })).sort((a, b) => a.at - b.at);
    for (const [n, a] of runs.entries()) {
      for (let k = n + 1; k < runs.length && runs[k]!.at - a.at < PlanBuilt.step; k++) {
        const b = runs[k]!, far = b.at - a.at;
        this.say(far < 1e-6 || a.high < b.low || b.high < a.low, `The wall steps by ${far.toFixed(2)} at ${a.at} ${a.low}`);
      }
    }
  }
  private standing(room: PlanRoom, solids: readonly Solid[]): void {
    const line = PlanWalls.line(room), doors = this.doorsOf(room);
    for (const [i, { kind, foot }] of solids.entries()) {
      const least = PlanSolids.clear(line, foot), touches = solids.slice(0, i).find(s => PlanBuilt.meet(s.foot, foot));
      this.say(least >= PlanSolids.margin - 0.001, `The ${kind} in ${room.id} stands in its wall`);
      this.say(!touches, `The ${kind} in ${room.id} stands in a ${touches?.kind}`);
      this.say(!doors.some(s => PlanBuilt.meet([this.ground.x(s), this.ground.y(s), 1, 1], foot)),
        `The ${kind} in ${room.id} stands in a doorway`);
    }
  }
  private static meet([a, b, c, d]: Solid['foot'], [x, y, w, h]: Solid['foot']): boolean {
    return a < x + w - 0.001 && x < a + c - 0.001 && b < y + h - 0.001 && y < b + d - 0.001;
  }
  private doorsOf(room: PlanRoom): number[] {
    return Furnisher.doors(room, { ground: this.ground, ways: this.plan.ways, leaving: this.plan.leaving });
  }
  // The doors of a room, by the wall each is in: a stair's is as wide as the stair.
  private doors(room: PlanRoom): void {
    const { ground, plan } = this, ends = [...plan.ways.flatMap(({ id, a, b, squares: s }) => [
      ...a === room.id ? [{ id, s: s[0]! }] : [], ...b === room.id ? [{ id, s: s.at(-1)! }] : []]),
    ...plan.leaving.filter(l => l.room === room.id && !l.inside).flatMap(l =>
      ground.squares(l.at).map(s => ({ id: l.id, s: ground.next(s, Ground.back(l.side)) }))
        .filter(({ s }) => room.squares.includes(s)))];
    // A small room that many ways were cut into since has no wall left to keep them apart.
    if (2 * (room.at[2] + room.at[3]) < 3 * new Set(ends.map(e => e.id)).size) { return; }
    for (const [i, { id, s }] of ends.entries()) {
      const by = ends.slice(0, i).find(e => e.id !== id
        && (e.s === s || Ground.sides.some(d => ground.next(s, d) === e.s)));
      this.say(!by, `The doors of ${by?.id} and ${id} touch in ${room.id}`);
    }
  }
  private use(room: PlanRoom, things: readonly PlanFixture[]): void {
    const { ground } = this, own = new Set(room.squares), [x, y, w, h] = room.at, upright = room.head % 2 === 1;
    // Twice how far each thing is off the line down the middle of the room.
    const middle = upright ? 2 * x + w : 2 * y + h;
    const off = new Map(things.map(f => [f, (upright ? 2 * f.at[0] + f.at[2] : 2 * f.at[1] + f.at[3]) - middle]));
    const altar = things.find(f => f.kind === 'altar'), lights = things.filter(f => f.kind === 'brazier');
    if (altar && !this.plan.shapes) {
      this.say(off.get(altar) === 0, `The altar in ${room.id} is off its middle`);
      this.say(lights.reduce((sum, f) => sum + off.get(f)!, 0) === 0, `The altar in ${room.id} has a light on one side`);
    }
    for (const bed of things.filter(f => f.kind === 'bed')) {
      const back = ground.squares(bed.at).map(s => ground.next(s, Ground.back(bed.facing)));
      this.say(back.some(s => !own.has(s)), `A bed in ${room.id} stands against no wall`);
    }
    const about = this.book.uses[room.use]?.pieces.some(p => p.kind === 'table' && p.clear);
    for (const { at } of things.filter(f => f.kind === 'table' && about)) {
      const round = [at[0] - 1, at[1] - 1, at[2] + 2, at[3] + 2] as const;
      const by = things.find(f => (f.kind === 'pillar' || f.kind === 'rack') && PlanBuilt.meet(f.at, round));
      this.say(!by, `A table in ${room.id} has a ${by?.kind} in the way of whoever sits at it`);
    }
  }
}
