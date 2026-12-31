import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// The sand that others were watched on. It is one bare oval, with a low spine down the middle of it to go round, and a
// gate every few steps along its wall.
export class SandRing {
  private static readonly middle: Point = [70, 54];
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [140, 108]), { round, box } = ArenaDraft, { middle, middle: [x, y] } = this;
    // Flat for a way at each of the four sides, where its great gates are.
    const at = (t: number): Point => [x + Math.max(-56, Math.min(56, 58 * Math.cos(t))), y + Math.max(-40, Math.min(40, 42 * Math.sin(t)))];
    d.room('sand', Array.from({ length: 96 }, (_, i) => at(i / 96 * 2 * Math.PI)));
    d.mark(round(middle, [53.5, 37.5], 80), { lies: 'ground' });
    for (const far of [0.62, 0.8]) {
      const ring = round(middle, [53.5 * far, 37.5 * far], 64);
      d.mark([...ring, ring[0]!], { lies: 'earth', line: true, wide: 3 });
    }
    this.spine(d);
    for (const i of [-4, -2, 0, 2, 4]) { for (const side of [1, 3] as const) { if (Math.abs(i) < 3 || side) { d.gate([x + i * 2.4, side === 1 ? y + 40 : y - 40], side, { wide: i ? 2.5 : 3 }); } } }
    for (const i of [-1, 1]) { d.gate([x + 56, y + i * 5], 0).gate([x - 56, y + i * 5], 2); }
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16 * 2 * Math.PI, [a, b] = [x + 53 * Math.cos(t), y + 37.6 * Math.sin(t)];
      if (Math.abs(a - x) > 14 && Math.abs(b - y) > 9) { d.thing('brazier', [Math.floor(a), Math.floor(b)]); }
    }
    d.mark(box(x - 2, y - 40, 4, 0.1), { lies: 'path' });
    return d.done({ kind: 'sand-ring', name: 'The ring of sand', start: [x, y + 12],
      asks: 'Open sand, a gate every few steps, and nothing to be behind: what you do not stop will reach you.' },
    { theme: 'arena', land: 'desert', wall: 2, thick: 3.4, foot: 1.2 });
  }
  // What is raced round: two turning posts, and between them what is left of old victories.
  private static spine(d: ArenaDraft): void {
    const [x, y] = this.middle, { box, round } = ArenaDraft;
    d.mark([...round([x - 22, y], [4, 4], 24), ...round([x + 22, y], [4, 4], 24)].sort((a, b) => a[0] - b[0]).slice(0, 0).concat(box(x - 22, y - 3, 44, 6)), { lies: 'slabs' });
    d.mark(round([x - 22, y], [4.4, 4.4], 24), { lies: 'slabs' }).mark(round([x + 22, y], [4.4, 4.4], 24), { lies: 'slabs' });
    for (const side of [-1, 1]) { d.thing('obelisk', [x + side * 22 - 1, y - 1], { size: [2, 2] }); }
    for (const [i, off] of [-15, -10, -5, 1, 6, 11].entries()) {
      const kind = d.chance.pick(`spine ${i}`, ['tomb', 'fallen', 'statue', 'tomb', 'none'] as const);
      if (kind === 'none') { continue; }
      d.thing(kind, [x + off, y - 1], { size: kind === 'statue' ? [1, 1] : [4, 2] });
    }
    for (const off of [-17, 16]) { d.thing('greatfire', [x + off, y - 1], { size: [2, 2] }); }
  }
}
