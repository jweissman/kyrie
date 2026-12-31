import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';
import { Walling } from './walling';

// A library that went on being added to. Four great rooms of shelves are set back to back about a round reading-room,
// and in each the shelves run another way from the one beside it.
export class TheStacks {
  private static readonly middle: Point = [68, 54];
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [136, 108]), { round, box } = ArenaDraft, { middle, middle: [x, y] } = this;
    const bay = (at: number): { at: number; wide: number; deep: number } => ({ at, wide: 8, deep: 3 });
    d.room('stacks', new Walling(8, 8).to(128, 8, bay(20), bay(100)).to(128, 100, bay(46)).to(8, 100, bay(20), bay(100))
      .to(8, 8, bay(46)).shut());
    const turned = d.chance.of('turned') < 0.5;
    for (const [i, [l, t]] of ([[10, 10], [72, 10], [10, 58], [72, 58]] as const).entries()) {
      this.shelves(d, [l, t, 54, 40], (i === 0 || i === 3) === turned);
    }
    d.mark(round(middle, [17, 17], 48), { lies: 'slabs' });
    for (const [far, wide, tone] of [[16, 0.7, 1], [15, 0.2, 2], [8, 0.4, 1]] as const) {
      const ring = round(middle, [far, far], 48);
      d.mark([...ring, ring[0]!], { lies: 'inlay', tone, line: true, wide, through: 0.4 });
    }
    d.mark(box(10, y - 2, 40, 4), { lies: 'carpet', tone: 1 }).mark(box(86, y - 2, 40, 4), { lies: 'carpet', tone: 1 });
    d.mark(box(x - 2, 10, 4, 26), { lies: 'carpet', tone: 1 }).mark(box(x - 2, 72, 4, 26), { lies: 'carpet', tone: 1 });
    d.thing('orrery', [x - 3, y - 3], { size: [6, 6] });
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12 * 2 * Math.PI;
      d.pier(round([x + 18.5 * Math.cos(t), y + 18.5 * Math.sin(t)], [1, 1], 14));
    }
    for (const [a, b] of [[56, 44], [77, 44], [56, 62], [77, 62]] as const) { d.thing('table', [a, b], { size: [4, 2] }); }
    for (const [a, b] of [[60, 41], [75, 41], [60, 66], [75, 66]] as const) { d.thing('brazier', [a, b]); }
    for (const at of [28, 108]) { d.gate([at, 5], 3).gate([at, 103], 1); }
    d.gate([x, 8], 3).gate([x, 100], 1).gate([5, y], 2).gate([131, y], 0).gate([8, 24], 2).gate([8, 84], 2).gate([128, 24], 0).gate([128, 84], 0);
    return d.done({ kind: 'the-stacks', name: 'The stacks', start: [x, y + 8],
      asks: 'Long narrow aisles between shelves: you see to the end of your own, and nothing of what walks in the next.' },
    { theme: 'palace', land: 'under', wall: 1.8, thick: 0.8 });
  }
  // One of its great rooms, in double shelves with a way through the middle of them; some have been cleared, and a fire
  // or a desk stands there.
  private static shelves(d: ArenaDraft, [l, t, w, h]: readonly [number, number, number, number], across: boolean): void {
    const [long, wide] = across ? [w, h] : [h, w], parts = across ? 3 : 2, each = Math.floor((long - 4 * (parts - 1)) / parts), step = 6;
    const [x, y] = this.middle;
    for (let row = 0; row * step + 2 <= wide; row++) {
      for (let part = 0; part < parts; part++) {
        const [along, aside] = [part * (each + 4), row * step + 1];
        for (const back of [0, 1]) {
          const at: Point = across ? [l + along, t + aside + back] : [l + aside + back, t + along], size: Point = across ? [each, 1] : [1, each];
          // Nothing of them comes near the reading-room.
          const near = [Math.max(at[0], Math.min(x, at[0] + size[0])), Math.max(at[1], Math.min(y, at[1] + size[1]))] as const;
          const name = `${l} ${t} ${row} ${part}`;
          if (Math.hypot(near[0] - x, near[1] - y) < 22 || d.chance.of(`gone ${name}`) < 0.1) { continue; }
          d.thing('shelf', at, { size, facing: across ? back ? 1 : 3 : back ? 0 : 2 });
        }
      }
    }
  }
}
