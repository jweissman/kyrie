import type { PlaceGround } from './place-ground';
import type { PlaceBook, PlaceWater } from './place-types';

// Each course of a place's water, the first the one that all the others are of; and which has which cell.
export interface Courses { all: PlaceWater[]; of: Map<number, string>; run: readonly number[] }

// The water of a place, which is there before the place is: a river from one side of the land to the other by the low
// ground, an arm of it about an island, another that meets it, and a canal that was dug from it.
export class PlaceWaters {
  private readonly courses: Courses = { all: [], of: new Map(), run: [] };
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
  private add(id: string, kind: PlaceWater['kind'], cells: readonly number[], wide: number): void {
    const { ground, courses } = this;
    courses.all.push({ id, kind, by: { pattern: kind, from: id === 'river' ? [] : ['river'] }, wide,
      cells: cells.map(n => ground.id(n)) });
    for (const n of cells) { if (!courses.of.has(n)) { courses.of.set(n, id); } }
  }
  // Water goes where the land is low, and does not run beside itself.
  private cost(n: number, was: number, except: readonly number[] = []): number {
    const { ground, ground: { chance, rise }, courses } = this;
    const beside = ground.about(n).filter(m => m !== was && courses.of.has(m) && !except.includes(m)).length;
    return 0.35 + rise[n]! * 0.5 + 1.9 * chance.field(...ground.at(n), { across: 2.6,
      which: 4 }) + beside * 9 + (courses.of.has(n) ? 99 : 0);
  }
  private river(): void {
    const { ground, ground: { chance, size: [wide, tall] }, book: { water } } = this, across = chance.of('comes') < 0.5;
    const back = chance.of('turned') < 0.5, mid = (many: number, of: string): number =>
      Math.floor(many * (0.28 + 0.44 * chance.of(of)));
    const ends = across ? [ground.n([0, mid(tall, 'in')]), ground.n([wide - 1, mid(tall, 'out')])]
      : [ground.n([mid(wide, 'in'), 0]), ground.n([mid(wide, 'out'), tall - 1])];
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
    const { ground, ground: { chance, size: [wide, tall], many }, courses: { run, of } } = this;
    const edge = Array.from({ length: many }, (_, n) => n).filter(n => {
      const [x, y] = ground.at(n), off = ground.from(run)[n]!;
      return (!x || !y || x === wide - 1 || y === tall - 1) && off > 5;
    });
    const at = edge[Math.floor(chance.of('joins at') * edge.length)],
      to = new Set(run.slice(Math.floor(run.length * 0.3), Math.ceil(run.length * 0.7)));
    if (at === undefined) { return; }
    const way = ground.way(at, to, (n, was) => to.has(n) ? 0 : this.cost(n, was, run));
    if (way.slice(0, -1).every(n => !of.has(n))) { this.add('brook', 'brook', way.slice(0, -1),
      this.book.water.wide * 0.4); }
  }
  // From the river, down the way it goes, and into it again further on: so many cells, as straight as may be.
  private canal(long: number): void {
    const { ground, courses: { run, of } } = this,
      mid = Math.floor(run.length * (0.5 + 0.1 * ground.chance.of('canal')));
    for (let k = 0; k < 6; k++) {
      const a = run[mid + k], b = run[mid + k + long];
      if (a === undefined || b === undefined) { return; }
      const way = ground.way(a, new Set([b]), (n, was) => n === b ? 0 : of.has(n) ? 999
        : 1 + ground.about(n).filter(m => m !== was && m !== a && m !== b && of.has(m)).length * 4);
      const own = way.slice(1, -1);
      if (own.length >= 3 && own.length < 14 && own.every(n => !of.has(n))) { this.add('canal', 'canal', own,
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
    for (const n of held) { of.set(n, 'lake'); }
  }
}
