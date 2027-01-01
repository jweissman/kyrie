import type { Chance } from '../chance';
import type { Side } from '../plan-types';
import type { CellAt, PlaceBook } from './place-types';

// The cells of a place by their numbers, row by row, and the ways between them.
export class PlaceGround {
  static readonly toward = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  readonly many: number;
  // How high each lies, as the land has it, before anybody built there.
  readonly rise: number[];
  constructor(readonly chance: Chance, readonly size: CellAt, { hills }: Pick<PlaceBook, 'hills'>) {
    this.many = size[0] * size[1];
    this.rise = Array.from({ length: this.many }, (_, n) => hills * chance.field(...this.at(n), { across: 5,
      which: 1 }));
  }
  static least(of: readonly number[]): number { return of.reduce((a, b) => b < a ? b : a, Infinity); }
  at(n: number): CellAt { return [n % this.size[0], Math.floor(n / this.size[0])]; }
  n([x, y]: CellAt): number { return x < 0 || y < 0 || x >= this.size[0] || y >= this.size[1] ? -1
    : y * this.size[0] + x; }
  id(n: number): string { const [x, y] = this.at(n); return `cell ${x} ${y}`; }
  next(n: number, side: Side): number {
    const [x, y] = this.at(n), [dx, dy] = PlaceGround.toward[side];
    return this.n([x + dx, y + dy]);
  }
  about(n: number): number[] { return ([0, 1, 2, 3] as const).map(s => this.next(n, s)).filter(m => m >= 0); }
  far(a: number, b: number): number {
    const [x, y] = this.at(a), [u, v] = this.at(b);
    return Math.hypot(x - u, y - v);
  }
  // How many steps from side to side each is from the nearest of some.
  from(begin: Iterable<number>): number[] {
    const far = new Array<number>(this.many).fill(Infinity), open = [...begin];
    for (const n of open) { far[n] = 0; }
    for (const n of open) {
      for (const m of this.about(n)) { if (far[m] === Infinity) { far[m] = far[n]! + 1; open.push(m); } }
    }
    return far;
  }
  // The best way from one cell to any of some others, by what it costs to go onto each from that before it.
  way(from: number, to: ReadonlySet<number>, cost: (n: number, was: number) => number): number[] {
    const far = new Map([[from, 0]]), by = new Map<number, number>(), open = new Set([from]);
    while (open.size) {
      const n = [...open].reduce((a, b) => far.get(b)! < far.get(a)! ? b : a);
      open.delete(n);
      if (to.has(n)) {
        const out = [n];
        for (let at = by.get(n); at !== undefined; at = by.get(at)) { out.unshift(at); }
        return out;
      }
      for (const m of this.about(n)) {
        const is = far.get(n)! + cost(m, n);
        if (is < (far.get(m) ?? Infinity)) { far.set(m, is); by.set(m, n); open.add(m); }
      }
    }
    return [];
  }
  side(from: number, to: number): Side { return ([0, 1, 2, 3] as const).find(s => this.next(from, s) === to)!; }
}
