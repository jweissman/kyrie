import { Traditions } from './traditions';
import { Furnisher } from './furnisher';
import { Ground } from './ground';
import type { Box, FloorPlan, PlanWay } from './plan-types';
import type { StructureThing } from './structure-types';

// What must hold of every plan, said in words where it does not: that it can be walked as it was asked for, and shows
// nothing that is not there.
export class PlanChecks {
  // What is drawn only where the world has one: nobody is to look for what was only furniture.
  static readonly real: readonly StructureThing[] = ['chest', 'find'];
  private readonly room = new Map<number, number>();
  private readonly ground: Ground;
  private readonly wrong: string[] = [];
  private constructor(private readonly plan: FloorPlan) { this.ground = new Ground(plan.width, plan.height); }
  static wrong(plan: FloorPlan): string[] {
    const checks = new PlanChecks(plan);
    checks.rooms(); checks.ways(); checks.crossings(); checks.doors(); checks.leaving(); checks.furniture();
    return checks.wrong;
  }
  private say(holds: boolean, otherwise: string): void { if (!holds) { this.wrong.push(otherwise); } }
  // Every square that any of a box is on.
  private squares([x, y, w, h]: Box): number[] {
    const [l, t] = [Math.floor(x), Math.floor(y)];
    return this.ground.squares([l, t, Math.ceil(x + w) - l, Math.ceil(y + h) - t]);
  }
  private rooms(): void {
    for (const [i, r] of this.plan.rooms.entries()) {
      this.say(r.squares.length > 3, `${r.id} has a floor of ${r.squares.length} squares`);
      for (const s of r.squares) { this.room.set(s, i); }
    }
    // Rooms told as a record may stand wall to wall, and PlanWalked says whether there is one.
    for (const [i, r] of this.plan.shapes ? [] : this.plan.rooms.entries()) {
      const near = r.squares.flatMap(s => this.ground.round(s)).find(s => (this.room.get(s) ?? i) !== i);
      this.say(near === undefined, `${r.id} touches ${this.plan.rooms[this.room.get(near ?? -1) ?? i]!.id}`);
    }
  }
  private ways(): void {
    for (const w of this.plan.ways.filter(w => !w.stopped)) {
      const at = w.squares.map(s => this.plan.rooms[this.room.get(s) ?? -1]?.id);
      this.say(at[0] === w.a && at.at(-1) === w.b, `${w.id} does not go from ${w.a} to ${w.b}`);
      this.say(at.length > (w.mouth ? 1 : 2) && at.slice(1, -1).every(id => id === undefined),
        `${w.id} goes through a room`);
      this.say(w.squares.every((s, i) => !i || Ground.sides.some(d => this.ground.next(w.squares[i - 1]!, d) === s)),
        `${w.id} is broken off`);
      this.say(new Set(w.squares).size === w.squares.length, `${w.id} goes over itself`);
    }
  }
  // Two ways share a square only where one goes straight over the other.
  private crossings(): void {
    const by = new Map<number, PlanWay>();
    for (const w of this.plan.ways) {
      for (const [i, s] of w.squares.entries()) {
        const other = this.room.has(s) ? undefined : by.get(s);
        if (!this.room.has(s)) { by.set(s, w); }
        if (!other) { this.say(!w.over.includes(s), `${w.id} goes over nothing`); continue; }
        const j = other.squares.indexOf(s), gone = Math.abs(w.squares[i - 1]! - w.squares[i + 1]!);
        const straight = gone + Math.abs(other.squares[j - 1]! - other.squares[j + 1]!) === 2 + 2 * this.plan.width;
        this.say(w.over.includes(s) && straight, `${w.id} runs along with ${other.id}`);
      }
    }
  }
  private doors(): void {
    const ways = new Map(this.plan.ways.map(w => [w.id, w]));
    for (const d of this.plan.doors) {
      const way = ways.get(d.way), to = this.room.get(this.ground.next(d.square, d.side));
      const hangs = !!way && way.squares.includes(d.square) && to !== undefined;
      this.say(hangs && [way.a, way.b].includes(this.plan.rooms[to]!.id), `The door of ${d.way} hangs in no wall`);
    }
    this.say(new Set(this.plan.doors.map(d => d.way)).size === this.plan.doors.length, 'A way has two doors');
  }
  private leaving(): void {
    const used = new Set(this.plan.ways.flatMap(w => w.squares));
    for (const l of this.plan.leaving) {
      const own = this.squares(l.at), room = this.plan.rooms.findIndex(r => r.id === l.room);
      this.say(own.every(s => l.inside ? this.room.get(s) === room : !this.room.has(s) && !used.has(s)),
        `${l.id} leaves through something`);
      this.say(!!l.inside || own.some(s => this.room.get(this.ground.next(s, Ground.back(l.side))) === room),
        `${l.id} does not leave ${l.room}`);
    }
  }
  private furniture(): void {
    for (const room of this.plan.rooms) {
      const own = new Set(room.squares), full = new Set<number>();
      const here = this.plan.fixtures.filter(f => f.room === room.id);
      for (const f of here) {
        // One told of in parts of a square takes all of each that it is on.
        const at = Traditions.portal(f.kind) ? Traditions.posts(f.at).flatMap(box => this.squares(box))
          : this.squares(f.at);
        this.say(at.every(s => own.has(s) && !full.has(s)), `A ${f.kind} in ${room.id} stands in something`);
        this.say(!!f.of || !PlanChecks.real.includes(f.kind), `A ${f.kind} in ${room.id} is nothing of the world's`);
        for (const s of at) { full.add(s); }
      }
      const doors = Furnisher.doors(room, { ground: this.ground, ways: this.plan.ways, leaving: this.plan.leaving });
      const reached = new Set(doors.slice(0, 1));
      for (const s of reached) {
        for (const d of Ground.sides) {
          const n = this.ground.next(s, d);
          if (own.has(n) && !full.has(n)) { reached.add(n); }
        }
      }
      this.say(doors.every(d => reached.has(d)), `${room.id} cannot be crossed for its furniture`);
    }
  }
}
