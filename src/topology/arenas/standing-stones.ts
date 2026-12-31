import type { Point, Side } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// A ring of stones in a clearing, older than whoever fights there, with nothing about it but trees. Two rings of tall
// stones stand round a flat one, and past them it is open grass, where there is nothing to be behind.
export class StandingStones {
  private static readonly middle: Point = [64, 62];
  private static readonly round = 2 * Math.PI;
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [128, 124]), { round, box } = ArenaDraft, { middle, middle: [x, y] } = this;
    const edge = (t: number): number => 54 + 2.4 * Math.sin(t * 3 + d.chance.of('three') * 6)
      + 1.6 * Math.sin(t * 5 + d.chance.of('five') * 6);
    const at = (r: number, t: number): Point => [x + r * Math.cos(t), y + r * Math.sin(t)];
    d.room('clearing', Array.from({ length: 72 }, (_, i) => {
      const t = i / 72 * this.round;
      return at(edge(t), t);
    }));
    d.mark(box(0, 0, 128, 124), { lies: 'ground' });
    this.trodden(d, at);
    this.stones(d, at);
    // What the stones were put up about, and the fires that somebody has lit.
    d.mark(round(middle, [6.5, 6.5], 32), { lies: 'setts' });
    d.thing('tomb', [x - 2, y - 1], { size: [4, 2] });
    for (const turn of [0.06, 0.19, 0.31, 0.44, 0.56, 0.69, 0.81, 0.94]) {
      const [a, b] = at(25, turn * this.round);
      if (d.chance.of(`fire ${turn}`) < 0.7) { d.thing('greatfire', [Math.round(a) - 1, Math.round(b) - 1], { size: [2, 2] }); }
    }
    const ways = Array.from({ length: 12 }, (_, i) => (i + 0.5) / 12 * this.round);
    for (const t of ways) { d.landing(at(edge(t) - 2, t), (Math.round(t / this.round * 4) + 2) % 4 as Side); }
    this.trees(d, ways, (t, off) => at(edge(t) + off, t));
    return d.done({ kind: 'standing-stones', name: 'The standing stones', start: [x, y + 3],
      asks: 'Open grass all round and a few tall stones: stay by the stones and be come round on, or run and be shot at.' },
    { theme: 'dusk', land: 'forest', wall: 0, foot: 0, piers: 2.6, monoliths: true });
  }
  // Where feet have worn the grass off: round the stones, and out to the four quarters.
  private static trodden(d: ArenaDraft, at: (r: number, t: number) => Point): void {
    const ring = Array.from({ length: 49 }, (_, i) => at(19.5 + 0.5 * Math.sin(i * 1.7), i / 48 * this.round));
    d.mark(ring, { lies: 'earth', line: true, wide: 2.2, through: 0.45 });
    for (const [i, turn] of [0.25, 0.75, 0.02, 0.48].entries()) {
      const bend = (i ? 0.12 : 0) * (d.chance.of(`bend ${i}`) - 0.5);
      const line = Array.from({ length: 12 }, (_, k) => at(6 + 4.6 * k, (turn + bend * (k / 11) ** 2) * this.round));
      d.mark(line, { lies: 'earth', line: true, wide: i ? 2 : 3, through: 0.45 });
    }
  }
  // The outer ring near enough whole; the inner in pairs, open to the south; and a double row of small ones going off.
  private static stones(d: ArenaDraft, at: (r: number, t: number) => Point): void {
    const stone = (name: string, r: number, t: number, [wide, deep]: readonly [number, number]): void => {
      const [x, y] = at(r, t), [c, s] = [Math.cos(t), Math.sin(t)];
      const corner = (u: number, v: number, i: number): Point => {
        const [p, q] = [u * deep * (0.85 + 0.3 * d.chance.of(`${name} ${i}`)), v * wide * (0.85 + 0.3 * d.chance.of(`${name} ${i}.`))];
        return [x + p * c - q * s, y + p * s + q * c];
      };
      d.pier([corner(-1, -0.7, 0), corner(-0.6, -1, 1), corner(0.7, -1, 2), corner(1, -0.5, 3), corner(1, 0.7, 4),
        corner(0.6, 1, 5), corner(-0.7, 1, 6), corner(-1, 0.6, 7)]);
    };
    for (let i = 0; i < 22; i++) {
      const t = (i + 0.5) / 22 * this.round, gone = d.chance.of(`outer ${i}`);
      if (Math.abs(t - 0.25 * this.round) < 0.2) { continue; }
      if (gone > 0.24) { stone(`outer ${i}`, 32, t, [1.7, 1]); } else if (gone > 0.08) { this.down(d, at(32, t)); }
    }
    for (let i = 0; i < 5; i++) {
      const t = 0.25 * this.round + (i + 1) / 6 * this.round;
      for (const side of [-0.13, 0.13]) { stone(`inner ${i} ${side}`, 14, t + side, [1.5, 1.2]); }
    }
    for (let i = 0; i < 4; i++) { for (const side of [-1, 1]) { stone(`row ${i} ${side}`, 37 + i * 4, 0.25 * this.round + side * 4.5 / (37 + i * 4), [0.9, 0.7]); } }
  }
  private static down(d: ArenaDraft, [x, y]: Point): void {
    d.thing('rock', [Math.round(x) - 1, Math.round(y) - 1], { size: [2, 2] });
  }
  // The wood it is a clearing in: three trees deep, and thinner where foes come out from among them.
  private static trees(d: ArenaDraft, ways: readonly number[], at: (t: number, off: number) => Point): void {
    for (let row = 0; row < 3; row++) {
      const n = 104 + row * 4;
      for (let i = 0; i < n; i++) {
        const name = `${row} ${i}`, t = (i + row / 2 + 0.7 * (d.chance.of(`along ${name}`) - 0.5)) / n * this.round;
        if (ways.some(way => Math.abs(way - t) < 0.034)) { continue; }
        const [x, y] = at(t, 1.5 + row * 2.5 + 1.2 * d.chance.of(`off ${name}`)), size = d.chance.pick(`size ${name}`, [2, 3, 3, 4]);
        const kind = d.chance.of(`kind ${name}`) < 0.72 ? 'tree' : 'fir';
        d.beyond(kind, [Math.round(x - size / 2), Math.round(y - size / 2)], [size, size]);
      }
    }
  }
}
