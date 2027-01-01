import type { FloorPlan, PlanFixture, Point } from '../plan-types';
import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Cellarage } from './cellarage';
import { CutStone } from './cut-stone';
import { Dice } from './dice';
import { Devotions } from './devotions';
import { Fittings } from './fittings';
import { Grown } from './grown';
import { Housed } from './housed';
import { PropPainter } from './prop-painter';
import { Sights } from './sights';
import { Statues } from './statues';
import { StillLife } from './still-life';
import { Stones } from './stones';
import { TableLaid } from './table-laid';
import { Throne } from './throne';
import { ThingBrush, type Lamp, type Placed, type ThingPaint } from './thing-brush';

type Box = Placed['box'];

// What stands and lies in the rooms, each built up of a few plain shapes with a colour and a height, a square high
// being 1. The nearer hides the farther by its height alone, so that they are painted in any order.
export class Things {
  private static readonly stone: Colour = [150, 141, 124];
  private static readonly wood: Colour = [116, 82, 52];
  private static readonly dark: Colour = [66, 46, 31];
  private static readonly iron: Colour = [84, 84, 87];
  private static readonly cloth: Colour = [112, 46, 40];
  private static readonly flame: Colour = [255, 178, 96];
  private readonly by: ThingBrush;
  private constructor(to: ThingPaint, private readonly face: Colour, private readonly own: boolean) {
    this.by = new ThingBrush(to);
  }
  // What takes long to paint, and lights nothing.
  private static readonly great: ReadonlySet<PlanFixture['kind']> = new Set<PlanFixture['kind']>(['canopy', 'statue', 'figure', 'effigy']);
  static of(plan: FloorPlan, to: ThingPaint): Lamp[] {
    const { on } = to, things = new Things(to, Stones.of(plan).face, !!plan.shapes);
    for (const f of plan.fixtures) {
      if (Things.great.has(f.kind) || Grown.isTree(f.kind)) {
        // A wall-sized tile need not grow the rest of the forest. Include the crown and its shadow.
        const [x, y, w, h] = f.at, { unit, left, top } = on.from, reach = Math.max(w, h) * 1.6 + 2;
        if (x + w + reach < left || y + h + reach < top || x - reach > left + on.wide / unit
          || y - reach > top + on.tall / unit) { continue; }
      }
      things.thing(f, plan);
    }
    return things.by.lamps;
  }
  // One of them by itself.
  static one(plan: FloorPlan, thing: PlanFixture, to: ThingPaint): Lamp[] {
    const things = new Things(to, Stones.of(plan).face, !!plan.shapes);
    things.thing(thing, plan);
    return things.by.lamps;
  }
  private thing({ kind, at, facing, prop, cut, laid }: PlanFixture, { from: [ox, oy] }: FloorPlan): void {
    const [x, y, w, h] = at, dice = new Dice((x - ox) * 977 + (y - oy) * 31 + kind.length);
    const placed: Placed = { box: at, cx: x + w / 2, cy: y + h / 2, across: w >= h, facing, dice, face: this.face };
    if (kind === 'gem') { CutStone.paint(cut ?? 'spire', [placed.cx, placed.cy], this.face, this.by.on); return; }
    if (kind === 'statue' || kind === 'figure') {
      new Statues(placed, this.by).paint(kind === 'statue' ? 'guard' : 'enthroned'); return;
    }
    if (kind === 'books' || kind === 'fountain' || kind === 'logs') {
      new StillLife(placed, this.by).paint(kind); return;
    }
    if (kind === 'sunthrone') { Throne.paint(placed, this.by); return; }
    if (Fittings.paint(kind, placed, this.by) || Devotions.paint(kind, placed, this.by)
      || Cellarage.paint(kind, placed, this.by)) { return; }
    if (prop) {
      new PropPainter(this.by, placed).paint(prop, kind);
      this.by.on.profile(at, Fittings.depth(kind));
      return;
    }
    if (Grown.paint(kind, placed, this.by) || Housed.paint(kind, placed, this.by)
      || Sights.paint(kind, placed, this.by)) { return; }
    if (laid === 'crocks') { this.stocked(placed); return; }
    if (laid) { this.board(placed); new TableLaid(placed, this.by).lay(laid); return; }
    if (!this.stony(kind, placed) && !this.lit(kind, placed) && !this.wooden(kind, placed)
      && !this.kept(kind, placed)) { this.left(kind, placed); }
  }
  // A colour of cut stone, as it is in this building: one told as a record is of a stone of its own, its pillars too.
  private hewn([r, g, b]: Colour): Colour {
    const { face, own } = this;
    return own ? [r * (0.3 + 0.7 * face[0] / 118), g * (0.3 + 0.7 * face[1] / 107), b * (0.3 + 0.7 * face[2] / 92)]
      : [r, g, b];
  }
  private stony(kind: StructureThing, { box, cx, cy, across }: Placed): boolean {
    const { stone } = Things, [x, y, w, h] = box;
    switch (kind) {
      case 'pillar':
        this.by.box(box, this.hewn([104, 96, 84]), 0.2, 0.14);
        this.by.box(box, this.hewn([118, 109, 95]), 0.3, 0.19, 0.12);
        this.by.on.round(cx, cy, 0.27, { colour: this.hewn([132, 123, 107]), high: 0.98, sheer: true });
        this.by.on.round(cx, cy, 0.31, { colour: this.hewn(stone), high: 1.06, sheer: true });
        return true;
      case 'tomb': case 'bier':
        this.by.box(box, this.hewn([118, 110, 97]), 0.36); this.by.box(box, this.hewn([148, 139, 123]), 0.46, 0.2);
        if (kind === 'tomb') {
          if (across) { this.by.box([x + 0.3, y + 0.34, w - 0.6, h - 0.68], this.hewn([170, 161, 145]), 0.58, 0,
            0.14); }
          else { this.by.box([x + 0.34, y + 0.3, w - 0.68, h - 0.6], this.hewn([170, 161, 145]), 0.58, 0, 0.14); }
        }
        return true;
      case 'altar':
        this.by.box(box, this.hewn([146, 137, 120]), 0.55, 0.14, 0.03);
        this.by.box(across ? [x + w * 0.32, y + 0.13, w * 0.36, h - 0.26]
          : [x + 0.13, y + h * 0.32, w - 0.26, h * 0.36],
          Things.cloth, 0.57, 0, 0);
        for (const q of [0.16, 0.84]) { this.by.candle(across ? x + w * q : cx, across ? cy : y + h * q, 0.55); }
        this.by.lamps.push({ x: cx, y: cy, bright: 0.4, reach: 3.2 });
        return true;
      case 'throne':
        this.by.box(box, this.hewn([118, 109, 95]), 0.3, 0.06);
        this.by.box([cx - 0.4, cy - 0.4, 0.8, 0.8], [88, 61, 43], 0.62, 0, 0.04);
        this.by.box([cx - 0.26, cy - 0.26, 0.52, 0.52], Things.cloth, 0.66, 0);
        return true;
      default: return false;
    }
  }
  private lit(kind: StructureThing, placed: Placed): boolean {
    const { iron, flame } = Things, { box, cx, cy, facing } = placed;
    if (kind === 'brazier') {
      this.by.round(cx, cy, 0.3, ThingBrush.of3(iron, 0.8), 0.4); this.by.round(cx, cy, 0.34, iron, 0.6);
      this.by.on.round(cx, cy, 0.24, { colour: [214, 92, 38], high: 0.62, glow: true });
      if (!this.by.cold) { this.by.on.round(cx, cy, 0.14, { colour: flame, high: 0.74, to: 0.62, glow: true }); }
      this.by.burns([cx, cy], [0.95, 6], { wide: 0.27, high: 0.6 });
      return true;
    }
    if (kind !== 'hearth' && kind !== 'fire') { return false; }
    if (kind === 'hearth') { this.chimney(box, facing); }
    else {
      for (let i = 0; i < 9; i++) {
        this.by.round(cx + Math.cos(i * 0.7) * 0.36, cy + Math.sin(i * 0.7) * 0.34, 0.09, [104, 95, 82], 0.14);
      }
    }
    const long = Math.max(box[2], box[3]);
    if (kind === 'hearth' && long >= 4) { this.grate(placed, long); return true; }
    for (const [r, colour, high] of [[0.27, [208, 84, 34], 0.22], [0.18, [246, 140, 58], 0.3],
      [0.09, [255, 210, 130], 0.4]] as const) {
      if (this.by.cold && high > 0.25) { break; }
      this.by.on.round(cx, cy, r, { colour, high, to: high - 0.08, glow: true });
    }
    this.by.burns([cx, cy], [1.1, 7], { wide: 0.27, high: 0.22, steady: kind === 'hearth' });
    return true;
  }
  // A grate of four squares or more: a bed of coals the whole way along it, no two alike, and as many small fires on
  // that as there is room for.
  private grate({ cx, cy, across, dice }: Placed, long: number): void {
    const fires = Math.floor(long - 1), wide = long - 1.1;
    const coals: Colour[] = [[122, 40, 22], [176, 62, 28], [214, 92, 38]];
    for (let i = 0, of = Math.round(wide * 14); i < of; i++) {
      const off = ((i + dice.next()) / of - 0.5) * wide, aside = (dice.next() - 0.5) * 0.44;
      const at = across ? [cx + off, cy + aside] as const : [cx + aside, cy + off] as const;
      const high = 0.14 + 0.1 * dice.next(), colour = coals[Math.floor(dice.next() * 3)]!;
      this.by.on.round(...at, 0.09 + 0.05 * dice.next(), { colour, high, to: high - 0.06, glow: true });
    }
    for (let i = 0; i < fires; i++) {
      const off = ((i + 0.5) / fires - 0.5) * wide;
      this.by.burns(across ? [cx + off, cy] : [cx, cy + off], [1.5 / fires, 7],
        { wide: 0.27, high: 0.22, steady: true });
    }
  }
  // A fireplace open to the room, between its jambs and under the breast of its chimney; one that is told to face along
  // the wall it is in is seen from above alone.
  private chimney(box: Placed['box'], facing: number): void {
    const [x, y, w, h] = box, long = facing % 2 ? w : h, stone = [118, 108, 94] as const;
    if (long < Math.max(w, h)) {
      this.by.box(box, [92, 84, 74], 0.7, 0.06); this.by.box(box, [34, 26, 22], 0.2, 0.2, 0.1);
      return;
    }
    // What of it is nearest is kept low, so that its fire is seen.
    const jamb = long > 1 ? 0.34 : 0.2, side = facing === 1 ? 0.72 : 0.34, breast = facing === 3 ? 0.4 : 0.95;
    // Along the wall from so far to so far, and out from it.
    for (const [a, b, back, front, high, tone] of [[0.06, long - 0.06, 0.3, 0.94, 0.05, 0.28],
      [0.06, long - 0.06, 0.02, 0.36, breast, 1], [0.06, jamb, 0.02, 0.76, side, 1.12],
      [long - jamb, long - 0.06, 0.02, 0.76, side, 1.12]] as const) {
      const at = facing === 1 ? [x + a, y + back, b - a, front - back] as const
        : facing === 3 ? [x + a, y + 1 - front, b - a, front - back] as const
          : facing === 0 ? [x + back, y + a, front - back, b - a] as const
            : [x + 1 - front, y + a, front - back, b - a] as const;
      this.by.box(at, [stone[0] * tone, stone[1] * tone, stone[2] * tone], high, 0, 0.04);
    }
  }
  // A table with nothing on it.
  private board({ box, across }: Placed): void {
    const { wood, dark } = Things, [x, y, w, h] = box;
    this.by.box(box, dark, 0.3, 0.2); this.by.box(box, wood, 0.48, 0.12);
    for (const q of [1, 2]) {
      this.by.on.line(across ? [[x + 0.16, y + h * q / 3], [x + w - 0.16, y + h * q / 3]]
        : [[x + w * q / 3, y + 0.16], [x + w * q / 3, y + h - 0.16]], 0.03, { colour: dark, dark: 0.6 });
    }
  }
  private wooden(kind: StructureThing, placed: Placed): boolean {
    const { wood, dark } = Things, { box, cx, cy, across, dice } = placed, [x, y, w, h] = box;
    switch (kind) {
      case 'table': this.board(placed); this.set(box, dice); return true;
      case 'bench': this.by.box(box, wood, 0.26, across ? [0.1, 0.32, 0.1, 0.32] : [0.32, 0.1, 0.32, 0.1]); return true;
      case 'stool': this.by.round(cx, cy, 0.2, wood, 0.3); return true;
      case 'crate':
        this.by.box(box, dark, 0.48, 0.14, 0.02); this.by.box(box, wood, 0.5, 0.2, 0.02);
        this.by.on.line([[x + 0.22, y + 0.22], [x + w - 0.22, y + h - 0.22]], 0.06, { colour: dark, dark: 0.8 });
        return true;
      case 'barrel':
        this.by.on.round(cx, cy, 0.31, { colour: dark, high: 0.56 }); this.by.round(cx, cy, 0.25, [130, 92, 58], 0.54);
        this.by.on.line([[cx - 0.22, cy], [cx + 0.22, cy]], 0.03, { colour: dark, dark: 0.7 });
        return true;
      case 'shelf': this.shelf(box, across, dice); return true;
      case 'rack': this.rack(box, across); return true;
      default: return false;
    }
  }
  // What was left on a table.
  private set([x, y, w, h]: Box, dice: Dice): void {
    for (let i = 0; i < Math.round(w * h * 1.4); i++) {
      const at = [x + 0.35 + (w - 0.7) * dice.next(), y + 0.35 + (h - 0.7) * dice.next()] as const, what = dice.next();
      if (what < 0.4) { this.by.round(...at, 0.15, [148, 142, 128], 0.52); this.by.round(...at, 0.1, [112, 105, 93],
        0.52); }
      else if (what < 0.7) {
        this.by.round(...at, 0.075, [148, 112, 62], 0.66); this.by.round(...at, 0.045, [50, 22, 20], 0.66);
      }
      else { this.by.box([at[0] - 0.13, at[1] - 0.1, 0.26, 0.2], [172, 160, 132], 0.5, 0, 0); }
    }
  }
  private shelf([x, y, w, h]: Box, across: boolean, dice: Dice): void {
    const long = across ? w : h, n = Math.floor(long * 5.5), backs: Colour[] = [[118, 60, 46], [76, 84, 69],
      [132, 106, 66], [80, 69, 84], [146, 131, 103]];
    this.by.box([x, y, w, h], Things.dark, 0.78, 0.1, 0.02);
    for (let i = 0; i < n; i++) {
      const off = 0.15 + (long - 0.3) * i / n, wide = (long - 0.3) / n * 0.82, high = 0.76 + 0.08 * dice.next();
      this.by.box(across ? [x + off, y + 0.2, wide, 0.55] : [x + 0.2, y + off, 0.55, wide],
        backs[Math.floor(dice.next() * 5)]!, high, 0, 0);
    }
  }
  // A shelf of jars, with the plates in piles among them.
  private stocked({ box: [x, y, w, h], across, dice }: Placed): void {
    const long = across ? w : h, n = Math.floor(long * 2.7), step = (long - 0.3) / n;
    const clays: Colour[] = [[150, 92, 60], [128, 112, 84], [96, 104, 96], [168, 140, 98]];
    this.by.box([x, y, w, h], Things.dark, 0.62, 0.1, 0.02);
    for (let i = 0; i < n; i++) {
      const off = 0.15 + step * (i + 0.5), aside = 0.48 + 0.06 * dice.next(), plates = dice.next() < 0.3;
      const at = across ? [x + off, y + aside] as const : [x + aside, y + off] as const;
      const clay: Colour = plates ? [142, 133, 114] : clays[Math.floor(dice.next() * 4)]!;
      const r = step * (plates ? 0.48 : 0.4), high = plates ? 0.7 : 0.8 + 0.08 * dice.next();
      this.by.round(...at, r, clay, high);
      this.by.round(...at, r * (plates ? 0.66 : 0.5), ThingBrush.of3(clay, plates ? 0.86 : 0.42), high);
    }
  }
  private rack([x, y, w, h]: Box, across: boolean): void {
    this.by.box([x, y, w, h], Things.dark, 0.5, 0.26, 0.02);
    for (let i = 0; i < 6; i++) {
      const off = 0.2 + i * (Math.max(w, h) - 0.4) / 5;
      this.by.box(across ? [x + off - 0.03, y + 0.12, 0.06, 0.76] : [x + 0.12, y + off - 0.03, 0.76, 0.06],
        [126, 97, 66],
        0.62, 0, 0);
      this.by.box(across ? [x + off - 0.06, y + 0.1, 0.12, 0.2] : [x + 0.1, y + off - 0.06, 0.2, 0.12], [152, 154, 158],
        0.68, 0, 0);
    }
  }
  private kept(kind: StructureThing, { box, cx, cy, across, facing }: Placed): boolean {
    const { dark } = Things, [x, y, w, h] = box;
    switch (kind) {
      case 'bed': {
        const pillow: Box = facing === 0 ? [x + 0.16, y, 0.4, h] : facing === 2 ? [x + w - 0.56, y, 0.4, h]
          : facing === 1 ? [x, y + 0.16, w, 0.4] : [x, y + h - 0.56, w, 0.4];
        this.by.box(box, dark, 0.22); this.by.box(box, [112, 60, 50], 0.3, 0.16);
        this.by.box(pillow, [160, 150, 129], 0.36, across ? [0, 0.22, 0, 0.22] : [0.22, 0, 0.22, 0], 0.08);
        return true;
      }
      case 'urn':
        this.by.on.round(cx, cy, 0.25, { colour: [130, 87, 61], high: 0.5, to: 0.3 });
        this.by.round(cx, cy, 0.14, [120, 80, 56], 0.54); this.by.round(cx, cy, 0.09, [46, 30, 23], 0.54);
        return true;
      case 'chest':
        this.by.box([x, y + 0.14, 1, 0.72], [134, 93, 49], 0.4);
        this.by.box([x + 0.43, y + 0.22, 0.14, 0.56], [198, 164, 92], 0.43, 0, 0);
        return true;
      default: return false;
    }
  }
  private left(kind: StructureThing, { box: [x, y], cx, cy, dice }: Placed): void {
    if (kind === 'spike') {
      // A foot, and a point on it that leans a little; and most often a lesser one beside it.
      for (const [r, high, off] of [[dice.between(0.22, 0.3), dice.between(0.7, 1.1), [dice.either(0.06), 0.06]],
        [dice.between(0.12, 0.17), dice.between(0.3, 0.5), [dice.next() < 0.5 ? -0.27 : 0.27, 0.24]]] as const) {
        const at = [cx + off[0], cy + off[1]] as const, lean = dice.either(0.05);
        this.by.on.round(at[0], at[1], r * 1.3, { colour: [96, 86, 72], high: high * 0.22, to: 0 });
        this.by.on.round(at[0] + lean, at[1], r * 0.8, { colour: [112, 101, 85], high: high * 0.6, to: high * 0.12 });
        this.by.on.round(at[0] + lean * 1.6, at[1] - r * 0.1, r * 0.42,
          { colour: [134, 122, 103], high, to: high * 0.45 });
      }
    } else if (kind === 'mushroom') {
      for (let i = 0; i < 4; i++) {
        const high = dice.between(0.16, 0.32);
        this.by.on.round(x + dice.between(0.2, 0.8), y + dice.between(0.2, 0.8), dice.between(0.07, 0.15),
          { colour: [172, 143, 107], high, to: high - 0.08 });
      }
    } else if (kind === 'bones') {
      for (let i = 0; i < 4; i++) {
        const [u, v, turn] = [x + dice.between(0.28, 0.72), y + dice.between(0.28, 0.72), dice.next() * 3.1];
        this.by.lies.line([[u - 0.17 * Math.cos(turn), v - 0.17 * Math.sin(turn)], [u + 0.17 * Math.cos(turn), v
          + 0.17 * Math.sin(turn)]], 0.055, { colour: [178, 168, 145] });
      }
    } else if (kind === 'rubble') {
      for (let i = 0; i < 7; i++) {
        const r = 0.05 + 0.12 * dice.next() ** 2, tone = dice.between(0.8, 1.1),
          at = [x + dice.between(0.2, 0.8), y + dice.between(0.2, 0.8)] as const;
        this.by.on.shape(Array.from({ length: 6 }, (_, k) => {
          const turn = k * 1.047 + dice.next() * 0.6;
          return [at[0] + r * Math.cos(turn), at[1] + r * Math.sin(turn)] as const;
        }), { colour: ThingBrush.of3([114, 104, 89], tone), high: r * 1.6 });
      }
    } else if (kind === 'roots') {
      for (let i = 0; i < 3; i++) {
        const line = [[x + dice.between(0.15, 0.85), y + 0.1] as const];
        for (let k = 0; k < 5; k++) {
          const last = line.at(-1)!;
          line.push([Math.min(x + 0.92, Math.max(x + 0.08, last[0] + dice.either(0.18))), last[1] + 0.16]);
        }
        this.by.lies.line(line, 0.05, { colour: [86, 64, 44] });
      }
    } else if (kind === 'web') { this.web([x, y]); }
  }
  // From its corner of the square to where it hangs on either wall, thread after thread, with a few across them.
  private web([x, y]: Point): void {
    const thread = { colour: [168, 160, 146], dark: 0.3 } as const;
    for (const q of [0.3, 0.55, 0.8]) {
      this.by.lies.line([[x + 0.06 + q, y + 0.06], [x + 0.06 + q * 0.5, y + 0.06 + q * 0.5], [x + 0.06, y + 0.06 + q]],
        0.02, thread);
    }
    for (const [u, v] of [[0.85, 0.12], [0.55, 0.55], [0.12, 0.85]] as const) {
      this.by.lies.line([[x + 0.04, y + 0.04], [x + u, y + v]], 0.02, thread);
    }
  }
}
