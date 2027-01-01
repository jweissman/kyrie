import type { Box, FloorPlan, PlanFixture } from '../plan-types';
import type { StructureThing } from '../structure-types';
import { Brush, type Colour } from './brush';
import { CutStone } from './cut-stone';
import type { Sheet } from './sheet';
import { Stones } from './stones';
import { Things } from './things';
import { Turned } from './turned';

// row: that of the picture which its foot comes down to; under that nothing of it is seen.
interface Stood { thing: PlanFixture; row: number }

// Of a floor that is seen from close by, what stands alone on it and is no more than a few squares across. Each is
// stood up by itself, twice as large and made smaller, and laid on the picture when that is done, wherever nothing
// nearer hides it: so its edge is as smooth as a wall's.
export class Standing {
  private static readonly kinds: ReadonlySet<StructureThing> = new Set<StructureThing>(['greatfire', 'brazier',
    'statue', 'idol', 'greatthrone', 'sunthrone', 'throne', 'fallen', 'obelisk', 'altar', 'anvil', 'tomb', 'pillar', 'stool',
    'crate', 'barrel', 'urn', 'candles', 'bench', 'shelf', 'bier', 'chest', 'table', 'books', 'gem', 'basin']);
  // The points of the floor that are under them.
  readonly under: Uint8Array;
  private readonly by = new Map<number, Stood[]>();
  // Where each is seen, five numbers to a point: which of the picture's that is, its colour and how solid it is; the
  // nearest first.
  private readonly seen: number[] = [];
  // part: so much of it as is to be seen (PlanRelief); what stands off that is not worth the pains.
  constructor(private readonly sheet: Sheet, private readonly part: Box) {
    const { plan, wide, tall } = sheet, [left, top, across, down] = part;
    this.under = new Uint8Array(wide * tall);
    if (!sheet.how.close) { return; }
    for (const thing of plan.fixtures) {
      const [x, y, w, h] = thing.at;
      if (!Standing.kinds.has(thing.kind) || x + w < left - 1 || y + h < top - 1
        || x > left + across + 1 || y > top + down + 3) { continue; }
      const row = this.laid(plan, thing);
      this.by.set(row, [...this.by.get(row) ?? [], { thing, row }]);
    }
  }
  // Marks what is under it, and says how far down the picture that goes.
  private laid(plan: FloorPlan, thing: PlanFixture): number {
    const { under, sheet: { wide, tall, unit, from } } = this, [x, y, w, h] = thing.at;
    const on = new Brush(w * unit, h * unit, { unit, left: x, top: y });
    const lies = new Brush(1, 1, { unit, left: 0, top: 0 });
    Things.one(plan, thing, { on, lies });
    const [left, top] = [Math.round((x - from.left) * unit), Math.round((y - from.top) * unit)];
    let row = 0;
    for (let s = 0; s < on.high.length; s++) {
      const i = left + s % on.wide, j = top + Math.floor(s / on.wide);
      if (!on.paint[s * 4 + 3] || i < 0 || j < 0 || i >= wide || j >= tall) { continue; }
      under[j * wide + i] = 1;
      if (on.paint[s * 4 + 3]! > 0.5) { row = j; }
    }
    return row;
  }
  // Those that come down to a row are drawn when the picture has come up to it. top: the highest row painted so far in
  // each column; light: that which is on a place of that row.
  draw(row: number, top: Int32Array, light: (x: number) => Colour): void {
    const { sheet, sheet: { plan, wide, tall, unit, from } } = this;
    for (const { thing } of this.by.get(row) ?? []) {
      const [x, y, w, h] = thing.at, [cx, cy] = [x + w / 2, y + h / 2];
      const middle = Math.round((cx - from.left) * unit), own: Box = [-w / 2, -h / 2, w, h];
      const lit = light(Math.min(wide - 1, Math.max(0, middle)));
      const about = { ...plan, from: [plan.from[0] - cx, plan.from[1] - cy] as const };
      const { cut } = thing, { rgba, foot, wide: across, size: [, down] } = cut
        ? CutStone.drawn({ cut, unit, face: Stones.of(plan).face, light: lit }).dark
        : Turned.one({ unit, reach: Math.hypot(w, h) / 2, high: 2, light: lit }, (on, lies) => {
          Things.one(about, { ...thing, at: own }, { on, lies, cold: sheet.how.cold });
        }, [this.part[0] - cx, this.part[1] - cy, this.part[2], this.part[3]]);
      const [left, up] = [middle - foot[0], Math.round((cy - from.top) * unit) - foot[1]];
      for (let j = 0, p = 0; j < down; j++) {
        for (let i = 0; i < across; i++, p += 4) {
          const u = left + i, v = up + j;
          if (!rgba[p + 3] || u < 0 || v < 0 || u >= wide || v >= tall || v >= top[u]!) { continue; }
          this.seen.push(v * wide + u, rgba[p]!, rgba[p + 1]!, rgba[p + 2]!, rgba[p + 3]! / 255);
        }
      }
    }
  }
  // Laid on the picture, the farthest first.
  over(rgba: Uint8ClampedArray): void {
    const { seen } = this;
    for (let i = seen.length - 5; i >= 0; i -= 5) {
      const p = seen[i]! * 4, a = seen[i + 4]!;
      for (let k = 0; k < 3; k++) { rgba[p + k] = rgba[p + k]! * (1 - a) + seen[i + 1 + k]! * a; }
      rgba[p + 3] = Math.max(rgba[p + 3]!, a * 255);
    }
  }
}
