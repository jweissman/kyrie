import type { FloorPlan, PlanFixture, Point } from '../plan-types';
import type { Colour } from './brush';
import { Barge } from './barge';
import { Cellarage } from './cellarage';
import { CutStone } from './cut-stone';
import { Dice } from './dice';
import { Drapery } from './drapery';
import { Devotions } from './devotions';
import { Fittings } from './fittings';
import { Grown } from './grown';
import { Housed } from './housed';
import { Ironwork } from './ironwork';
import { Joinery } from './joinery';
import { Monuments } from './monuments';
import { PropPainter } from './prop-painter';
import { Sights } from './sights';
import { Statues } from './statues';
import { StillLife } from './still-life';
import { Stones } from './stones';
import { TableLaid } from './table-laid';
import { Throne } from './throne';
import { Undergrowth } from './undergrowth';
import { ThingBrush, type Lamp, type Placed, type ThingPaint } from './thing-brush';

// What stands and lies in the rooms, each built up of a few plain shapes with a colour and a height, a square high
// being 1. The nearer hides the farther by its height alone, so that they are painted in any order.
export class Things {
  private readonly by: ThingBrush;
  private constructor(to: ThingPaint, private readonly face: Colour) {
    this.by = new ThingBrush(to);
  }
  // What takes long to paint, and lights nothing.
  private static readonly great: ReadonlySet<PlanFixture['kind']> = new Set<PlanFixture['kind']>([
    'emptybarge', 'ladenbarge', 'fishstall', 'fishbasket', 'netrack', 'washingline',
    'canopy', 'statue', 'figure', 'effigy', 'basalt', 'serac', 'tor', 'hoodoo', 'tidepool', 'flowstone',
    'heather', 'bracken', 'bulrush', 'pricklypear', 'bamboo', 'iris', 'fireweed']);
  static of(plan: FloorPlan, to: ThingPaint): Lamp[] {
    const { on } = to, things = new Things(to, Stones.of(plan).face);
    for (const f of plan.fixtures) {
      if (Things.great.has(f.kind) || Grown.isTree(f.kind)) {
        // A wall-sized tile need not grow the rest of the forest. Include the crown and its shadow.
        const [x, y, w, h] = f.at, { unit, left, top } = on.from, reach = Math.max(w, h) * 1.6 + 2;
        if (x + w + reach < left || y + h + reach < top || x - reach > left + on.wide / unit
          || y - reach > top + on.tall / unit) { continue; }
      }
      things.thing(f, plan);
    }
    for (const h of plan.shapes?.hangings ?? []) { Drapery.hang(h, things.by); }
    return things.by.lamps;
  }
  // One of them by itself.
  static one(plan: FloorPlan, thing: PlanFixture, to: ThingPaint): Lamp[] {
    const things = new Things(to, Stones.of(plan).face);
    things.thing(thing, plan);
    return things.by.lamps;
  }
  private thing(fixture: PlanFixture, { from: [ox, oy], fixtures }: FloorPlan): void {
    const { kind, at, facing, prop, cut, laid } = fixture;
    const [x, y, w, h] = at, dice = new Dice((x - ox) * 977 + (y - oy) * 31 + kind.length);
    const placed: Placed = { box: at, cx: x + w / 2, cy: y + h / 2, across: w >= h, facing, dice, face: this.face };
    if (kind === 'emptybarge' || kind === 'ladenbarge') {
      new Barge(placed, this.by).paint(kind === 'ladenbarge');
      const line = Barge.line(fixture, fixtures);
      if (line) { Barge.tie(placed, this.by, line); }
      return;
    }
    if (kind === 'gem') { CutStone.paint(cut ?? 'spire', [placed.cx, placed.cy], this.face, this.by.on); return; }
    if (kind === 'statue' || kind === 'figure') {
      new Statues(placed, this.by).paint(kind === 'statue' ? 'guard' : 'enthroned'); return;
    }
    if (kind === 'books' || kind === 'fountain' || kind === 'logs') {
      new StillLife(placed, this.by).paint(kind); return;
    }
    if (kind === 'sunthrone') { Throne.paint(placed, this.by); return; }
    if (laid === 'crocks') { Joinery.paint('shelf', placed, this.by, true); return; }
    if (kind === 'table' && !prop) { new TableLaid(placed, this.by).lay('trestle', laid); return; }
    if (Joinery.paint(kind, placed, this.by) || Fittings.paint(kind, placed, this.by)
      || Devotions.paint(kind, placed, this.by) || Cellarage.paint(kind, placed, this.by)) { return; }
    if (prop) {
      new PropPainter(this.by, placed, laid).paint(prop, kind);
      this.by.on.profile(at, Fittings.depth(kind));
      return;
    }
    if (Grown.paint(kind, placed, this.by) || Housed.paint(kind, placed, this.by)
      || Ironwork.paint(kind, placed, this.by) || Monuments.paint(kind, placed, this.by)
      || Sights.paint(kind, placed, this.by) || Undergrowth.paint(kind, placed, this.by)) { return; }
    if (kind === 'web') { this.web([x, y]); }
    else if (kind === 'fire' || kind === 'hearth') { this.lit(kind, placed); }
  }
  private lit(kind: 'fire' | 'hearth', placed: Placed): void {
    const { box, cx, cy, facing } = placed;
    if (kind === 'hearth') { this.chimney(box, facing); }
    else {
      for (const s of [-1, 1]) {
        for (let i = -4; i <= 4; i++) {
          this.by.round(cx + i * 0.065, cy + s * i * 0.055, 0.066, i % 3 ? [71, 43, 30] : [98, 54, 36], 0.16);
        }
      }
      for (let i = 0; i < 9; i++) {
        this.by.round(cx + Math.cos(i * 0.7) * 0.36, cy + Math.sin(i * 0.7) * 0.34, 0.09, [104, 95, 82], 0.14);
      }
    }
    const long = Math.max(box[2], box[3]);
    if (kind === 'hearth' && long >= 4) { this.grate(placed, long); return; }
    for (const [r, colour, high] of [[0.27, [208, 84, 34], 0.22], [0.18, [246, 140, 58], 0.3],
      [0.09, [255, 210, 130], 0.4]] as const) {
      if (this.by.cold && high > 0.25) { break; }
      this.by.on.round(cx, cy, r, { colour, high, to: high - 0.08, glow: true });
    }
    this.by.burns([cx, cy], [1.1, 7], { wide: 0.27, high: 0.22, steady: kind === 'hearth' });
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
      [long - jamb, long - 0.06, 0.02, 0.76, side, 1.12],
      [0.03, long - 0.03, 0.02, 0.4, breast + 0.07, 0.72],
      [0.06, long - 0.06, 0.04, 0.36, breast + 0.11, 1.3],
      [0.03, jamb + 0.03, 0.4, 0.79, side + 0.06, 1.34],
      [long - jamb - 0.03, long - 0.03, 0.4, 0.79, side + 0.06, 1.34],
      [0.04, long - 0.04, 0.84, 0.97, 0.09, 0.71]] as const) {
      const at = facing === 1 ? [x + a, y + back, b - a, front - back] as const
        : facing === 3 ? [x + a, y + 1 - front, b - a, front - back] as const
          : facing === 0 ? [x + back, y + a, front - back, b - a] as const
            : [x + 1 - front, y + a, front - back, b - a] as const;
      this.by.box(at, [stone[0] * tone, stone[1] * tone, stone[2] * tone], high, 0, 0.04);
    }
  }
  // From its corner of the square to where it hangs on either wall, thread after thread, with a few across them.
  private web([x, y]: Point): void {
    const thread = { colour: [205, 200, 192], dark: 0.55 } as const;
    for (const q of [0.3, 0.55, 0.8]) {
      this.by.lies.line([[x + 0.06 + q, y + 0.06], [x + 0.06 + q * 0.5, y + 0.06 + q * 0.5], [x + 0.06, y + 0.06 + q]],
        0.032, thread);
    }
    for (const [u, v] of [[0.91, 0.07], [0.69, 0.27], [0.55, 0.55], [0.27, 0.69], [0.07, 0.91]] as const) {
      this.by.lies.line([[x + 0.04, y + 0.04], [x + u, y + v]], 0.032, thread);
    }
  }
}
