import { Ground } from './ground';
import type { FloorPlan, Point, Side } from './plan-types';
import { PlanWalls } from './plan-walls';

// The rock of a floor that no way goes through, though what is open lies on either side of it: a wall however near two
// things were laid, so that nobody sees a way there is not.
export class PlanSeams {
  // Half as thick as such a wall is; and half of what stands at a corner.
  private static readonly half = PlanWalls.rock * 0.8;
  private static readonly pier = PlanSeams.half + 0.04;
  private readonly ground: Ground;
  // What is on each square, as a room or a stair; which squares are open at all; and which go on to one another.
  private readonly room = new Map<number, string>();
  private readonly stair = new Map<number, { id: string; room: string; side: Side }>();
  private readonly on: Set<number>;
  private readonly goes = new Set<string>();
  private constructor(private readonly plan: FloorPlan) {
    this.ground = new Ground(plan.width, plan.height);
    for (const r of plan.rooms) { for (const s of r.squares) { this.room.set(s, r.id); } }
    for (const l of plan.leaving) {
      if (!l.inside) { for (const s of this.ground.squares(l.at)) { this.stair.set(s, l); } }
    }
    for (const { squares } of plan.ways) {
      for (const [i, s] of squares.slice(1).entries()) {
        this.goes.add(`${s} ${squares[i]!}`).add(`${squares[i]!} ${s}`);
      }
    }
    this.on = new Set([...this.room.keys(), ...this.stair.keys(), ...plan.ways.flatMap(w => w.squares)]);
    for (const r of plan.rooms) {
      const line = PlanWalls.line(r);
      for (const s of this.ground.squares(r.at)) {
        if (!this.on.has(s) && this.leans(line, s)) { this.room.set(s, r.id); }
      }
    }
    for (const s of this.room.keys()) { this.on.add(s); }
  }
  // Whether a room with a round or a slanted wall comes some way into a square that is not of it.
  private leans(line: readonly Point[], s: number): boolean {
    const [x, y] = [this.ground.x(s), this.ground.y(s)];
    return [0.04, 0.5, 0.96].some(u => [0.04, 0.5, 0.96].some(v => PlanWalls.holds(line, x + u, y + v)));
  }
  static of(plan: FloorPlan): Point[][] {
    // A building told as a record has its walls where the record has them.
    if (plan.shapes) { return []; }
    const seams = new PlanSeams(plan), over = plan.ways.flatMap(w => w.over);
    return [...seams.between(), ...over.flatMap(s => seams.crossed(s)), ...seams.parted(), ...seams.grazed()];
  }
  // Between any two squares that are open and lie side by side, and do not go on to one another.
  private between(): Point[][] {
    const { ground, on, room, stair } = this;
    return [...on].flatMap(s => ([0, 1] as const).flatMap(side => {
      const n = ground.next(s, side), from = stair.get(s) ?? stair.get(n), inner = stair.has(s) ? n : s;
      if (!on.has(n) || this.joined(s, n)
        || (from && (stair.get(s) === stair.get(n) || (room.get(inner) === from.room && side % 2 === from.side % 2)))) {
        return [];
      }
      return [this.wall(n, side), ...this.past(s, side)];
    }));
  }
  // Rock that water wore bulges past the square it is in: the wall goes on some way past either end, where nothing goes
  // through there.
  private past(s: number, side: 0 | 1): Point[][] {
    if (this.plan.made !== 'cave') { return []; }
    const { ground } = this;
    return ([1 - side, 3 - side] as Side[]).flatMap(along => {
      const a = ground.next(s, along), b = ground.next(a, side);
      return a < 0 || b < 0 || this.joined(a, b) ? [] : [this.wall(b, side, along < 2 ? [0, 0.5] : [0.5, 1])];
    });
  }
  private joined(s: number, n: number): boolean {
    return this.goes.has(`${s} ${n}`) || (this.room.has(s) && this.room.get(s) === this.room.get(n));
  }
  // The wall a square has toward the one before it, across the page or down it.
  private wall(square: number, side: 0 | 1, [from, to]: readonly [number, number] = [0, 1]): Point[] {
    const [x, y] = [this.ground.x(square), this.ground.y(square)], { half } = PlanSeams;
    return side ? PlanWalls.box([x + from, y - half], [x + to, y + half])
      : PlanWalls.box([x - half, y + from], [x + half, y + to]);
  }
  // Where a way goes over another: a pier at each corner; and in rock that water wore a wall from it some of the way
  // along both of them, so that neither is worn through to the other beside the place where they cross.
  private crossed(s: number): Point[][] {
    const { ground, plan: { made } } = this;
    const piers = [0, 1, 2, 3].map(i => this.stands(ground.x(s) + i % 2, ground.y(s) + (i >> 1)));
    return made !== 'cave' ? piers : piers.concat(Ground.sides.flatMap(d => ([1, 3] as const).flatMap(turn => {
      const aside = (d + turn) % 4 as Side, n = ground.next(s, d), m = ground.next(n, aside);
      return this.joined(n, m) ? [] : [this.wall(aside < 2 ? m : n, aside % 2 as 0 | 1, d < 2 ? [0, 0.5] : [0.5, 1])];
    })));
  }
  private stands(x: number, y: number): Point[] {
    const { pier } = PlanSeams;
    return PlanWalls.box([x - pier, y - pier], [x + pier, y + pier]);
  }
  // Two ways out of one corner of a room, one across the page and one down it: what stands between them.
  private parted(): Point[][] {
    const { ground, plan } = this, out = new Map<number, number[]>();
    for (const { squares: s } of plan.ways) {
      for (const [from, to] of [[s[0]!, s[1]!], [s.at(-1)!, s.at(-2)!]] as const) {
        if (this.room.has(from)) { out.set(from, [...out.get(from) ?? [], to]); }
      }
    }
    return [...out].flatMap(([, next]) => next.flatMap((a, i) => next.slice(i + 1).flatMap(b => {
      const [ax, ay, bx, by] = [ground.x(a), ground.y(a), ground.x(b), ground.y(b)];
      return Math.abs(ax - bx) === 1 && Math.abs(ay - by) === 1
        ? [this.stands(Math.max(ax, bx), Math.max(ay, by))] : [];
    })));
  }
  // A room with a slanted wall may lean over a part of a square that is a way's and none of its own: its wall there,
  // where nothing goes on from the square to the room.
  private grazed(): Point[][] {
    const { ground, goes, plan: { rooms, ways } } = this;
    const past = [...new Set(ways.flatMap(w => w.squares.slice(1, -1)))];
    return rooms.flatMap(room => {
      const [l, t, w, h] = room.at, own = new Set(room.squares), line = PlanWalls.line(room);
      return past.filter(s => {
        const [x, y] = [ground.x(s), ground.y(s)];
        return x >= l && y >= t && x < l + w && y < t + h && !own.has(s)
          && !Ground.sides.some(d => own.has(ground.next(s, d)) && goes.has(`${s} ${ground.next(s, d)}`));
      }).flatMap(s => line.flatMap((p, i) =>
        PlanSeams.band(p, line[(i + 1) % line.length]!, [ground.x(s), ground.y(s)])));
    });
  }
  // What of a straight wall is in a square, as thick as a wall between two things.
  private static band([ax, ay]: Point, [bx, by]: Point, [x, y]: Point): Point[][] {
    const [dx, dy] = [bx - ax, by - ay], cuts = [0, 1];
    for (const [from, along, low] of [[ax, dx, x], [ay, dy, y]] as const) {
      if (along) { for (const edge of [low, low + 1]) { cuts.push((edge - from) / along); } }
    }
    const inside = cuts.filter(t => t >= 0 && t <= 1 && ax + dx * t >= x - 1e-6 && ax + dx * t <= x + 1 + 1e-6
      && ay + dy * t >= y - 1e-6 && ay + dy * t <= y + 1 + 1e-6).sort((a, b) => a - b), long = Math.hypot(dx, dy);
    if (inside.length < 2 || !long) { return []; }
    const [u, v] = [dx / long * this.half, dy / long * this.half];
    const [p, q] = [inside[0]!, inside.at(-1)!].map((t, i): Point =>
      [ax + dx * t + (i ? u : -u), ay + dy * t + (i ? v : -v)]);
    return [[[p![0] - v, p![1] + u], [q![0] - v, q![1] + u], [q![0] + v, q![1] - u], [p![0] + v, p![1] - u]]];
  }
}
