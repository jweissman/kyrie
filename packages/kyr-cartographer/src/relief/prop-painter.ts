import type { StructureLaid } from '../structure-types';
import type { Point } from '../plan-types';
import type { Layer, Prop } from '../prop-patterns';
import { Armour } from './harness';
import { Seats } from './seats';
import { TableLaid } from './table-laid';
import { Wayside } from './wayside';
import { Craft } from './craft';
import { Instrument } from './instrument';
import { Sanctuary } from './sanctuary';
import { Statues } from './statues';
import { StillLife } from './still-life';
import { Trees } from './trees';
import { motifs, type Stroke } from './motifs';
import type { Placed, ThingBrush } from './thing-brush';

interface Frame { origin: Point; right: Point; down: Point; lift: number }

// An oriented rectangle. Turning a part also turns its contents, keeping their heights and round profiles.
export class PropPainter {
  private craft?: Craft;
  private instrument?: Instrument;
  private sanctuary?: Sanctuary;
  constructor(private readonly by: ThingBrush, private readonly it: Placed,
    private readonly setting?: Exclude<StructureLaid, 'crocks'>) {}
  paint(prop: Prop, kind: string): void {
    const wide = kind === 'inlay' || kind === 'worktable';
    if (wide || kind === 'find') {
      this.craft = new Craft(this.it, this.by);
      this.craft.timber(prop, kind === 'worktable');
    }
    const { box: [x, y, w, h], facing } = this.it;
    const across = Math.max(w, h), depth = Math.min(w, h);
    const size = Math.min(depth, across / (wide ? 2 : 1)), length = wide ? size * 2 : size;
    const [a, b] = w >= h ? [length, size] : [size, length];
    const origin: Point = [x + (w - a) / 2, y + (h - b) / 2];
    const frame = this.turn({ origin, right: [a, 0], down: [0, b], lift: 0 }, wide ? (facing + 3) % 4 : 0);
    for (const part of prop.parts) { this.part(frame, part); }
    this.craft?.finish();
    this.instrument?.finish();
    this.sanctuary?.finish();
  }
  private at({ origin: [x, y], right: [a, b], down: [c, d] }: Frame, u: number, v: number): Point {
    return [x + a * u + c * v, y + b * u + d * v];
  }
  private turn(frame: Frame, times: number): Frame {
    if (!times) { return frame; }
    const { right: [a, b], down, lift } = frame;
    return this.turn({ origin: this.at(frame, 1, 0), right: down, down: [-a, -b], lift }, times - 1);
  }
  private part(frame: Frame, { at: [x, y, w, h], lift, turn, draw }: Layer): void {
    const { right: [a, b], down: [c, e] } = frame;
    const own = this.turn({ origin: this.at(frame, x, y), right: [a * w, b * w], down: [c * h, e * h],
      lift: frame.lift + lift }, turn);
    if (typeof draw !== 'string') {
      for (const part of draw.parts) { this.part(own, part); }
      return;
    }
    const unit = Math.min(Math.hypot(...own.right), Math.hypot(...own.down)) / 10;
    const design = motifs[draw];
    if (this.craft || !Array.isArray(design)) {
      const [cx, cy] = this.at(own, 0.5, 0.5), half = unit * 5;
      const placed: Placed = { ...this.it, cx, cy, box: [cx - half, cy - half, 2 * half, 2 * half] };
      const angle = Math.atan2(own.right[1], own.right[0]);
      if (Array.isArray(design)) {
        this.craft!.part(draw, design, placed, [own.lift, angle, Math.hypot(...own.right)]);
      } else if (typeof design !== 'string') {
        if ('chair' in design) { new Seats(placed, this.by).paint(design.chair); }
        else if ('armour' in design) { new Armour(placed, this.by).paint(design.armour); }
        else if ('wayside' in design) { new Wayside(placed, this.by).paint(design.wayside); }
        else if ('table' in design) { new TableLaid(this.it, this.by).lay(design.table, this.setting); }
        else if ('tree' in design) { new Trees(placed, this.by).paint(design.tree, own.lift, angle); }
        else {
          this.sanctuary ??= new Sanctuary(this.it, this.by);
          this.sanctuary.part(design.shrine, placed, own.lift, angle);
        }
      } else if (design === 'bound' || design === 'spread' || design === 'fountain') {
        new StillLife(placed, this.by).paint(design, own.lift, angle);
      } else if (design === 'guard' || design === 'bust' || design === 'victory' || design === 'enthroned') {
        new Statues(placed, this.by).paint(design, own.lift, angle);
      } else {
        this.instrument ??= new Instrument(this.it, this.by);
        this.instrument.part(design, placed, own.lift, angle);
      }
      return;
    }
    for (const stroke of design) { this.stroke(own, unit, stroke); }
    if (draw === 'orbit') { this.ticks(own, unit); }
    if (draw === 'coals') {
      const [cx, cy] = this.at(own, 0.5, 0.5);
      this.by.lamps.push({ x: cx, y: cy, bright: 0.55, reach: 3 });
    }
  }
  private ticks(frame: Frame, unit: number): void {
    const [x, y] = this.at(frame, 0.5, 0.5), n = unit * this.by.on.unit > 6 ? 48 : 12;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, major = !(i % (n / 12));
      const path = [major ? 3.84 : 4.18, 4.52].map((r): Point =>
        [x + r * unit * Math.cos(a), y + r * unit * Math.sin(a)]);
      this.by.on.line(path, 0.09 * unit,
        { colour: [235, 199, 127], high: frame.lift + 0.01 });
    }
  }
  private stroke(frame: Frame, unit: number, { colour, points, width, radius, rise }: Stroke): void {
    const path = points.map(p => this.at(frame, Math.floor(p / 10) / 10, p % 10 / 10));
    frame.lift += 0.018;
    const high = frame.lift;
    if (radius) { this.by.dome([...path[0]!, radius * unit], colour, high + (rise ?? 0), high); }
    else if (width) { this.by.on.line(path, width * unit, { colour, high }); }
    else { this.by.on.shape(path, { colour, high }); }
  }
}
