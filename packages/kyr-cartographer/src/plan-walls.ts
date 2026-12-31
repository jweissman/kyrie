import { Chance } from './chance';
import { Ground } from './ground';
import type { FloorPlan, PlanLeaving, PlanRoom, PlanWay, Point, Side } from './plan-types';

// Where a way or a stair comes into a room: the room, and the two ends of its width, on the floor there.
export interface Mouth { id: string; room: string; ends: readonly [Point, Point] }

// All that is open of a floor, in squares of the plan: its rooms, its corridors and its stairs, each a shape, and each
// of the last two going on into its rooms until the whole of its width is floor. The wall is about them all together: a
// drawing lays them over one another, so that where a corridor comes into a room there is no line between them.
export class PlanWalls {
  // Half the width of a corridor, of one to be crawled through, and of one that water made; and how much rock is left
  // between two things that lie side by side.
  static readonly half = 0.5;
  private static readonly low = 0.26;
  private static readonly worn = 0.46;
  // A crawl that water made: uneven as it is, it is nowhere shut.
  private static readonly tight = 0.34;
  static readonly rock = 0.2;
  private static readonly hand = new Chance('walls');
  private readonly ground: Ground;
  private readonly rooms: ReadonlyMap<string, { room: PlanRoom; line: Point[] }>;
  // What is on each square: a room by its id, a stair by its own, or the ways there.
  private readonly on = new Map<number, Set<string>>();
  private readonly mouths: Mouth[] = [];
  private constructor(private readonly plan: FloorPlan) {
    this.ground = new Ground(plan.width, plan.height);
    this.rooms = new Map(plan.rooms.map(room => [room.id, { room, line: PlanWalls.line(room) }]));
    for (const r of plan.rooms) { for (const s of r.squares) { this.on.set(s, new Set([r.id])); } }
    for (const l of plan.leaving) {
      if (!l.inside) { for (const s of this.ground.squares(l.at)) { this.on.set(s, new Set([l.id])); } }
    }
    for (const w of plan.ways) {
      for (const s of w.squares) { this.on.set(s, (this.on.get(s) ?? new Set()).add(w.id)); }
    }
  }
  static of(plan: FloorPlan): (readonly Point[])[] { return new PlanWalls(plan).shapes(); }
  static mouths(plan: FloorPlan): Mouth[] {
    const walls = new PlanWalls(plan);
    walls.shapes();
    return walls.mouths;
  }
  private shapes(): (readonly Point[])[] {
    const { plan } = this;
    return [...[...this.rooms.values()].map(r => r.line),
      ...plan.ways.flatMap(w => w.mouth ? [...w.mouth] : plan.made === 'cave' ? [this.wandering(w)] : this.straight(w)),
      ...plan.leaving.filter(l => !l.inside).flatMap(l => l.mouth ? [...l.mouth] : [this.mouth(l)]),
      ...plan.shapes?.yards?.map(y => y.outline) ?? []];
  }
  // Whether a point is within a line; or within any of several shapes.
  static holds(line: readonly Point[], x: number, y: number): boolean {
    let n = 0;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[j]!, [bx, by] = line[i]!;
      if (ay <= y !== by <= y && (bx - ax) * (y - ay) / (by - ay) + ax > x) { n += by > ay ? 1 : -1; }
    }
    return n !== 0;
  }
  static open(shapes: readonly (readonly Point[])[], x: number, y: number): boolean {
    return shapes.some(line => this.holds(line, x, y));
  }
  // A room's own line, all the points of it: a round one's are the corners it is bent past.
  static line({ shape, outline }: Pick<PlanRoom, 'shape' | 'outline'>): Point[] {
    if (shape !== 'cave' && shape !== 'round') { return outline; }
    return outline.flatMap((p, i): Point[] => {
      const a = this.middle(outline[(i + outline.length - 1) % outline.length]!, p),
        b = this.middle(p, outline[(i + 1) % outline.length]!);
      return [0, 1 / 3, 2 / 3].map(t => this.bent([a, p, b], t));
    });
  }
  private static middle(a: Point, b: Point): Point { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  private static bent([a, p, b]: readonly [Point, Point, Point], t: number): Point {
    const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a[0] * u + p[0] * v + b[0] * w, a[1] * u + p[1] * v + b[1] * w];
  }
  private at(square: number): Point { return [this.ground.x(square) + 0.5, this.ground.y(square) + 0.5]; }
  private static off([x, y]: Point, side: Side, far: number): Point {
    return [x + Ground.dx[side] * far, y + Ground.dy[side] * far];
  }
  // From the middle of an opening back into a room, until both its edges are on the floor of it; none where they never
  // are.
  static into(line: readonly Point[], from: Point, back: Side, half: number): [Point, Point] | undefined {
    const along = (back + 1) % 4 as Side;
    for (let far = 0; far < 3; far += 0.25) {
      const to = this.off(from, back, far), ends: [Point, Point] = [this.off(to, along, half - 0.02),
        this.off(to, along, 0.02 - half)];
      if (ends.every(([x, y]) => this.holds(line, x, y))) { return ends; }
    }
    return undefined;
  }
  private opening(id: string, from: Point, { back, half, of }: { back: Side; half: number; of: string }): Point {
    const { line } = this.rooms.get(id)!, ends = PlanWalls.into(line, from, back, half);
    this.mouths.push({ id: of, room: id, ends: ends ?? [from, from] });
    return ends ? PlanWalls.middle(...ends) : from;
  }
  // Where a way begins and ends: in each of its rooms, or at the edge of its last square where it goes on unknown or
  // is stopped.
  private ends(way: PlanWay, half: number): [Point, Point] {
    const s = way.squares, n = s.length, { ground } = this;
    const [first, last] = [ground.side(s[1]!, s[0]!), ground.side(s[n - 2]!, s[n - 1]!)];
    const known = this.rooms.has(way.a) && this.rooms.has(way.b);
    const begins = this.on.get(s[0]!)!.has(way.a) ? way.a : way.b;
    return [this.opening(begins, this.at(s[0]!), { back: first, half, of: way.id }),
      way.open !== undefined || way.stopped || !known ? PlanWalls.off(this.at(s[n - 1]!), last, 0.5)
        : this.opening(begins === way.a ? way.b : way.a, this.at(s[n - 1]!), { back: last, half, of: way.id })];
  }
  static box([ax, ay]: Point, [bx, by]: Point): Point[] {
    const [l, r, t, f] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by)];
    return [[l, t], [r, t], [r, f], [l, f]];
  }
  // A corridor that was built or cut, a straight run after another, as wide as its squares.
  private straight(way: PlanWay): Point[][] {
    const { squares: s } = way, half = way.kind === 'crawl' ? PlanWalls.low : PlanWalls.half, { ground } = this;
    const [begins, ends] = this.ends(way, half), out: Point[][] = [];
    for (let i = 0; i < s.length - 1;) {
      const side = ground.side(s[i]!, s[i + 1]!);
      let j = i + 1;
      while (j < s.length - 1 && ground.side(s[j]!, s[j + 1]!) === side) { j++; }
      const from = i ? PlanWalls.off(this.at(s[i]!), side, -half) : begins;
      const to = j < s.length - 1 ? PlanWalls.off(this.at(s[j]!), side, half) : ends;
      const along = (side + 1) % 4 as Side, [right, left] = ([along, Ground.back(along)] as const)
        .map(d => half - (this.beside(way, [i, j], d) ? PlanWalls.rock : 0));
      out.push(PlanWalls.box(PlanWalls.off(from, along, right!), PlanWalls.off(to, along, -left!)));
      i = j;
    }
    return out;
  }
  // Whether something else that is open lies along a run of a way on a side of it.
  private beside(way: PlanWay, [i, j]: readonly [number, number], side: Side): boolean {
    return way.kind !== 'crawl' && way.squares.slice(i, j + 1).some((s, n) => this.close(way, i + n, side) && !way.over.includes(s));
  }
  // Whether a way's square lies hard against something on a side that it does not go on to there.
  private close(way: PlanWay, i: number, side: Side): boolean {
    const s = way.squares, next = this.ground.next(s[i]!, side);
    const inside = i === 0 || (i === s.length - 1 && way.open === undefined && !way.stopped);
    if (inside || next === s[i - 1] || next === s[i + 1]) {
      return false;
    }
    return (this.on.get(next)?.size ?? 0) > 0
      && !this.plan.ways.some(w => w.over.includes(s[i]!) && w.squares.includes(next));
  }
  // How many squares of the corridors of a plan lie hard against a room or a corridor they do not go on to.
  static hugged(plan: FloorPlan): string[] {
    const walls = new PlanWalls(plan);
    return plan.ways.flatMap(w => w.squares.flatMap((s, i) => Ground.sides.some(d => walls.close(w, i, d)) ? [`${w.id} ${s}`] : []));
  }
  // How far out of line a point is, a half to either side, always the same for where it is.
  private odd([x, y]: Point, which: number): number {
    const [ox, oy] = this.plan.from;
    return PlanWalls.hand.at(Math.round((x - ox) * 2), Math.round((y - oy) * 2), which) - 0.5;
  }
  // One nobody made: bent where its squares turn, and a little wider here and narrower there.
  private wandering(way: PlanWay): Point[] {
    const { worn, tight } = PlanWalls, half = way.kind === 'crawl' ? tight : worn, [begins, ends] = this.ends(way, half);
    const bent = way.squares.slice(1, -1).map((s): Point => {
      const p = this.at(s);
      return [p[0] + this.odd(p, 5) * 0.3, p[1] + this.odd(p, 6) * 0.3];
    });
    // Straight out of its room, whatever it does after.
    const line = [begins, ...bent, ends], mids = line.slice(1).map((p, i) => PlanWalls.middle(line[i]!, p));
    const middle: Point[] = [begins, ...line.slice(1, -1).flatMap((p, i) => [0, 0.25, 0.5, 0.75].map(t =>
      PlanWalls.bent([mids[i]!, p, mids[i + 1]!], t))), mids.at(-1)!, ends];
    const sides = middle.map((p, i): [Point, Point] => {
      const [a, b] = [middle[Math.max(0, i - 1)]!, middle[Math.min(middle.length - 1, i + 1)]!];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
      const wide = half + this.odd([Math.round(p[0]), Math.round(p[1])], 7) * 0.12;
      return [[p[0] + nx * wide, p[1] + ny * wide], [p[0] - nx * wide, p[1] - ny * wide]];
    });
    return [...sides.map(([p]) => p), ...sides.map(([, q]) => q).reverse()];
  }
  // A stair or a passage that leaves, from its far end into the room it leaves.
  private mouth({ id, at: [x, y, w, h], side, room }: PlanLeaving): Point[] {
    const half = (side % 2 ? w : h) / 2, middle: Point = [x + w / 2, y + h / 2], long = (side % 2 ? h : w) / 2;
    const at = PlanWalls.off(middle, side, -long - 0.5);
    const from = this.opening(room, at, { back: Ground.back(side), half, of: id });
    const to = PlanWalls.off(middle, side, long), along = (side + 1) % 4 as Side;
    return PlanWalls.box(PlanWalls.off(from, along, half), PlanWalls.off(to, along, -half));
  }
}
