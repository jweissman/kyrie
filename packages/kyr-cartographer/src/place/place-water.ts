import type { PlaceGround } from './place-ground';
import type { Side } from '../plan-types';
import type { PlaceBook, PlaceWater } from './place-types';

// Each course of a place's water, the first the one that all the others are of; and which has which cell.
// narrow: those that go through a cell and leave it dry on both hands, and the sides that each goes out by there.
export interface Courses { all: PlaceWater[]; of: Map<number, string>; run: readonly number[];
  narrow: Map<number, { course: string; sides: Side[] }> }

// The water of a place, which is there before the place is: a river from one side of the land to the other by the low
// ground, an arm of it about an island, another that meets it, and a canal that was dug from it.
export class PlaceWaters {
  private readonly courses: Courses = { all: [], of: new Map(), run: [], narrow: new Map() };
  // As wide as one goes that a ward has room for, with a quay on either hand.
  static readonly through = 12;
  private constructor(private readonly ground: PlaceGround, private readonly book: PlaceBook) {}
  static of(ground: PlaceGround, book: PlaceBook): Courses {
    const waters = new PlaceWaters(ground, book), { chance } = ground, { water } = book;
    waters.river();
    if (chance.of('arm') < water.arm) { waters.arm(); }
    if (chance.of('joins') < water.joins) { waters.joins(); }
    if (water.canal) { waters.canal(water.canal); }
    if (water.lake) { waters.lake(water.lake); }
    return waters.courses;
  }
  // Whether water goes over a side of a cell: of a wide one over each that is wet; of a narrow one where it was led.
  static flows(ground: PlaceGround, courses: Courses, n: number, side: Side): boolean {
    const m = ground.next(n, side);
    return this.out(courses, n, side) && (m < 0 || this.out(courses, m, (side + 2) % 4 as Side));
  }
  private static out({ of, narrow }: Courses, n: number, side: Side): boolean {
    return of.has(n) || !!narrow.get(n)?.sides.includes(side);
  }
  // What is narrow is told with the cell that it comes from and the one that it goes to.
  private led(id: string, kind: PlaceWater['kind'], way: readonly number[], wide: number): void {
    const { ground, courses: { all, narrow, of } } = this, cells = way.filter(n => !of.has(n));
    for (const n of cells) {
      const i = way.indexOf(n), sides = [way[i - 1], way[i + 1]].filter(m => m !== undefined).map(m => ground.side(n,
        m));
      // It comes in from without, where the land ends.
      if (!i) { sides.push(([0, 1, 2, 3] as const).find(s => ground.next(n, s) < 0)!); }
      narrow.set(n, { course: id, sides });
    }
    all.push({ id, kind, by: { pattern: kind, from: ['river'] }, wide, cells: cells.map(n => ground.id(n)) });
  }
  private wet(n: number): boolean { return this.courses.of.has(n) || this.courses.narrow.has(n); }
  private add(id: string, kind: PlaceWater['kind'], cells: readonly number[], wide: number): void {
    const { ground, courses } = this;
    courses.all.push({ id, kind, by: { pattern: kind, from: id === 'river' ? [] : ['river'] }, wide,
      cells: cells.map(n => ground.id(n)) });
    for (const n of cells) { if (!courses.of.has(n)) { courses.of.set(n, id); } }
  }
  // Water goes where the land is low, and does not run beside itself.
  private cost(n: number, was: number, except: readonly number[] = []): number {
    const { ground, ground: { chance, rise } } = this;
    const beside = ground.about(n).filter(m => m !== was && this.wet(m) && !except.includes(m)).length;
    return 0.35 + rise[n]! * 0.5 + 1.9 * chance.field(...ground.at(n), { across: 2.6,
      which: 4 }) + beside * 9 + (this.wet(n) ? 99 : 0);
  }
  private river(): void {
    const { ground, ground: { chance, size: [wide, tall] }, book: { water } } = this, across = chance.of('comes') < 0.5;
    const back = chance.of('turned') < 0.5;
    const [a, b] = ['in', 'out'].map(of => Math.floor((across ? tall : wide) * (0.28 + 0.44 * chance.of(of)))) as
      [number, number];
    const ends = across ? [ground.n([0, a]), ground.n([wide - 1, b])] : [ground.n([a, 0]), ground.n([b, tall - 1])];
    const run = ground.way(ends[back ? 1 : 0]!, new Set([ends[back ? 0 : 1]!]), (n, was) => this.cost(n, was));
    Object.assign(this.courses, { run });
    this.add('river', water.kind, run, water.wide);
  }
  // About a piece of ground in the middle, from above it to below it.
  private arm(): void {
    const { ground, courses: { run } } = this, mid = Math.floor(run.length * (0.4 + 0.2 * ground.chance.of('island')));
    const [a, b] = [run[mid - 3], run[mid + 3]];
    if (a === undefined || b === undefined) { return; }
    const near = new Set(run.slice(mid - 2, mid + 3).flatMap(n => ground.about(n)));
    const way = ground.way(a, new Set([b]), (n, was) => n === b ? 0 : run.includes(n) ? 999 : (near.has(n) ? 6 : 1)
      + (ground.about(n).filter(m => m !== was && m !== a && m !== b && run.includes(m)).length ? 5 : 0));
    if (way.slice(1, -1).some(n => run.includes(n)) || way.length > 14) { return; }
    this.add('arm', 'river', way.slice(1, -1), this.book.water.wide * 0.6);
  }
  private joins(): void {
    const { ground, ground: { chance, size: [wide, tall], many }, courses: { run } } = this;
    const edge = Array.from({ length: many }, (_, n) => n).filter(n => {
      const [x, y] = ground.at(n), off = ground.from(run)[n]!;
      return (!x || !y || x === wide - 1 || y === tall - 1) && off > 5;
    });
    const at = edge[Math.floor(chance.of('joins at') * edge.length)],
      to = new Set(run.slice(Math.floor(run.length * 0.3), Math.ceil(run.length * 0.7)));
    if (at === undefined) { return; }
    const way = ground.way(at, to, (n, was) => to.has(n) ? 0 : this.cost(n, was, run));
    if (way.slice(0, -1).every(n => !this.wet(n))) { this.led('brook', 'brook', way, 8); }
  }
  // From the river, down the way it goes, and into it again further on: so many cells, as straight as may be.
  private canal(long: number): void {
    const { ground, courses: { run } } = this,
      mid = Math.floor(run.length * (0.5 + 0.1 * ground.chance.of('canal')));
    for (let k = 0; k < 6; k++) {
      const a = run[mid + k], b = run[mid + k + long];
      if (a === undefined || b === undefined) { return; }
      const way = ground.way(a, new Set([b]), (n, was) => n === b ? 0 : this.wet(n) ? 999
        : 1 + ground.about(n).filter(m => m !== was && m !== a && m !== b && this.wet(m)).length * 4);
      const own = way.slice(1, -1);
      if (own.length >= 3 && own.length < 14 && own.every(n => !this.wet(n))) { this.led('canal', 'canal', way,
        10); return; }
    }
  }
  // Where it was dammed: the cells about the middle of its course, and those beside them on the lower hand.
  private lake(many: number): void {
    const { ground, courses: { run, of, all } } = this,
      mid = Math.floor(run.length * (0.4 + 0.2 * ground.chance.of('lake')));
    const held = new Set(run.slice(mid, mid + Math.ceil(many / 2)));
    while (held.size < many) {
      const rim = [...held].flatMap(n => ground.about(n)).filter(n => !held.has(n) && !run.includes(n));
      const [low] = rim.sort((p, q) => ground.rise[p]! - ground.rise[q]!);
      if (low === undefined) { break; }
      held.add(low);
    }
    all.push({ id: 'lake', kind: 'lake', by: { pattern: 'lake', from: ['river'] }, wide: 64, cells: [...held].map(n =>
      ground.id(n)) });
    for (const n of held) { of.set(n, 'lake'); this.courses.narrow.delete(n); }
  }
}
