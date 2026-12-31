import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// A formal garden let go: hedges higher than a head, the one half of it the other turned about, with a court in the
// middle. It has no dead end, so that whoever is followed can always go on.
export class HedgeMaze {
  // How many alleys there are each way, and how far it is from one to the next: four squares of alley, two of hedge.
  private static readonly many = 17;
  private static readonly step = 6;
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [120, 120]), { many, step } = this, { box, round } = ArenaDraft, wide = many * step + 2;
    const at = (120 - wide) / 2, middle: Point = [60, 60];
    d.room('garden', box(at, at, wide, wide));
    d.mark(box(at, at, wide, wide), { lies: 'setts' });
    const shut = this.shut(d);
    d.strewn('hedge', Array.from({ length: wide }, (_, y) => Array.from({ length: wide }, (__, x) => this.hedged(shut, x, y))),
      [at, at]);
    d.mark(round(middle, [13, 13], 40), { lies: 'slabs' });
    for (const [far, tone] of [[11.5, 1], [6, 2]] as const) {
      const ring = round(middle, [far, far], 48);
      d.mark([...ring, ring[0]!], { lies: 'inlay', tone, line: true, wide: 0.5, through: 0.4 });
    }
    d.thing('fountain', [57, 57], { size: [6, 6] });
    for (const [x, y] of [[49, 49], [70, 49], [49, 70], [70, 70]] as const) { d.thing('statue', [x, y]); }
    for (const [x, y] of [[59, 47], [59, 71], [47, 59], [71, 59]] as const) { d.thing('greatfire', [x, y], { size: [2, 2] }); }
    const [near, far] = [at, at + wide], alley = (i: number): number => at + i * step + 4;
    for (const i of [2, 8, 14]) { d.gate([alley(i), far], 1).gate([alley(i), near], 3).gate([near, alley(i)], 2).gate([far, alley(i)], 0); }
    return d.done({ kind: 'hedge-maze', name: 'The king\'s maze', start: [60, 54], stops: { hedge: 'both' },
      asks: 'Alleys between hedges, and every one goes on: you hear them long before you see them, and never see far.' },
    { theme: 'garden', land: 'forest', wall: 0.9, thick: 0.6, foot: 0.4 });
  }
  // Which hedges between one alley and the next are whole: the way to it on its east, and on its south. One half is grown
  // by chance and the other is that half turned about; then every dead end is opened.
  private static shut(d: ArenaDraft): (side: 0 | 1, x: number, y: number) => boolean {
    const { many } = this, open = new Set<string>(), mid = (many - 1) / 2;
    const name = (side: number, x: number, y: number): string => `${side} ${x} ${y}`;
    const cut = (side: 0 | 1, x: number, y: number): void => {
      open.add(name(side, x, y));
      open.add(side ? name(1, many - 1 - x, many - 2 - y) : name(0, many - 2 - x, many - 1 - y));
    };
    const ways = (x: number, y: number): [0 | 1, number, number][] => ([[0, x, y], [1, x, y], [0, x - 1, y], [1, x, y - 1]] as [0 | 1, number, number][])
      .filter(([side, i, j]) => i >= 0 && j >= 0 && i < many - (side ? 0 : 1) && j < many - (side ? 1 : 0));
    const seen = new Set<string>(['0 0']), path: [number, number][] = [[0, 0]];
    while (path.length) {
      const [x, y] = path.at(-1)!;
      const next = ways(x, y).map(([side, i, j]) => ({ side, i, j, to: side ? [x, j === y ? y + 1 : y - 1] : [i === x ? x + 1 : x - 1, y] }))
        .filter(({ to }) => !seen.has(to.join(' ')));
      if (!next.length) { path.pop(); continue; }
      const { side, i, j, to } = d.chance.pick(`${x} ${y} ${next.length}`, next);
      cut(side, i, j); seen.add(to.join(' ')); path.push(to as [number, number]);
    }
    for (let y = 0; y < many; y++) {
      for (let x = 0; x < many; x++) {
        const all = ways(x, y), closed = all.filter(w => !open.has(name(...w)));
        if (all.length - closed.length < 2) { cut(...d.chance.pick(`on ${x} ${y}`, closed)); }
      }
    }
    const court = (x: number, y: number): boolean => Math.hypot(x - mid, y - mid) < 2.3;
    return (side, x, y) => !open.has(name(side, x, y)) && !(court(x, y) && court(x + (side ? 0 : 1), y + side));
  }
  private static hedged(shut: (side: 0 | 1, x: number, y: number) => boolean, x: number, y: number): boolean {
    const { many, step } = this, [i, j] = [Math.floor(x / step), Math.floor(y / step)], [u, v] = [x % step < 2, y % step < 2];
    if (!u && !v) { return false; }
    if (!i && u) { return !this.gated(y); }
    if (!j && v) { return !this.gated(x); }
    if (i === many) { return !this.gated(y); }
    if (j === many) { return !this.gated(x); }
    if (Math.hypot(x + 0.5 - 52, y + 0.5 - 52) < 13) { return false; }
    if (u && v) { return true; }
    return u ? shut(0, i - 1, j) : shut(1, i, j - 1);
  }
  // Where foes come in through the outer hedge.
  private static gated(n: number): boolean { return [2, 8, 14].some(i => Math.abs(n + 0.5 - (i * this.step + 4)) < 2); }
}
