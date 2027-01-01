import { Ground } from '../ground';
import type { Point, Side } from '../plan-types';
import { Blaze } from './blaze';
import type { Colour } from './brush';
import { Coarse } from './coarse';
import { Field } from './field';
import { FloorStone } from './floor';
import { Bay } from './glass/bay';
import { GlassLight } from './glass/glass-light';
import type { Rgb } from './glass/drawn';
import { Grain } from './grain';
import type { Land } from './land';
import { OpenSky } from './open-sky';
import type { PlanRelief } from './plan-relief';
import { Power } from './power';
import { RoomRow } from './room-row';
import { Surface } from './surface';
import { Standing } from './standing';
import { Walls } from './walls';

type Row = Float32Array;

// The whole put together, from the foot of the picture up: at every point the floor or the rock, and whatever stands
// there drawn up the page as far as it is high. What is nearer is drawn first, and nothing is drawn over it.
export class Raised {
  private static readonly lantern = [0.92, 0.84, 0.7] as const;
  // The light on it from without, under the ground and in the open; and how solid that is painted, a hair less than
  // all else, by which it is known.
  private static readonly without = [0.62, 0.61, 0.66] as const;
  private static readonly open = [0.74, 0.74, 0.8] as const;
  private static readonly outer = 254;
  // Things are drawn a little higher than they are told.
  static readonly over = Surface.rise;
  readonly rgba: Uint8ClampedArray<ArrayBuffer>;
  private readonly light: Record<'lamps' | 'here' | 'wallLamps' | 'wallHere' | 'close', Coarse>;
  private readonly moon: readonly { light: Coarse; colour: Colour }[];
  private readonly rooms: RoomRow;
  private readonly grains: Record<'mid' | 'great' | 'fine', Grain>;
  private readonly pits: Grain;
  private readonly rows: Record<'mid' | 'great' | 'fine', Row>;
  // The light on the row in hand, and that which comes to a wall on it; red, green and blue.
  private readonly lit: Row;
  private readonly wallLit: Row;
  private readonly beam: Rgb = [0, 0, 0];
  // Whether what is past its edges is no part of it (PlanShapes).
  private readonly aloft: boolean;
  // The place on the floor in hand, in squares.
  private readonly spot: [number, number] = [0, 0];
  // The highest row of each column that is solid all the way down. A suspended part occupies only the
  // pixels it has painted. Their alpha is already set when the floor or wall behind them comes to be drawn.
  private readonly top: Int32Array;
  // Which way a thing's side is turned, left to right.
  private readonly turned: Field;
  private readonly standing: Standing;
  // How high a wall that is cut low stands.
  private readonly cut: number;
  // How far off, in points, the rock is no more seen.
  private readonly dark: number;
  // And how far off there is no wall nor anything in it.
  private readonly band: number;
  // The columns that are worked out, from the first to before the last; and how far about what is seen they go, in
  // squares, which is as far as a thing that stands at its edge takes its light from.
  private readonly from: number;
  private readonly to: number;
  private static readonly about = 5;
  // sun: how much of it there is outside, for a room that coloured glass lights.
  constructor(private readonly of: PlanRelief, here: Field, private readonly sun = 1) {
    const { sheet: { wide, tall, unit, wall }, lamps, wallLamps, small } = of, by = unit / 4;
    const [a, b, c, d, e] = [lamps, here, wallLamps, of.beside(here), small.blurred(12.8)]
      .map(field => new Coarse(field, by, wide));
    this.aloft = of.plan.shapes?.aloft ?? false;
    this.light = { lamps: a!, here: b!, wallLamps: c!, wallHere: d!, close: e! };
    this.moon = of.moon.map(({ field, colour }) => ({ light: new Coarse(field, by, wide), colour }));
    this.rooms = new RoomRow(of.sheet);
    this.grains = { mid: Grain.of(unit, 9), great: Grain.of(unit * 3, 10), fine: of.sheet.stoneGrain(1 / 4, 11) };
    this.pits = Grain.of(unit * 0.45, 12);
    this.rows = { mid: new Float32Array(wide), great: new Float32Array(wide), fine: new Float32Array(wide) };
    this.lit = new Float32Array(wide * 3); this.wallLit = new Float32Array(wide * 3);
    this.top = new Int32Array(wide).fill(tall);
    this.rgba = new Uint8ClampedArray(wide * tall * 4);
    this.cut = Math.round(unit * wall.tall * Walls.cut);
    this.turned = of.shade.feet; this.dark = Math.floor(Walls.seen * unit) - 1;
    this.band = Math.ceil(unit * Math.max(0.5, wall.thick)) + 1;
    this.standing = new Standing(of.sheet, of.seen);
    // Whatever stands is drawn up the page and not aside: so nothing that is off to a side of what is seen, or over it,
    // is worth the pains.
    const [left, top, across] = of.seen, { from } = of.sheet, near = Raised.about;
    this.from = Math.max(0, (left - from.left - near) * unit);
    this.to = Math.min(wide, (left + across - from.left + near) * unit);
    for (let y = tall - 1, last = Math.max(0, (top - from.top - near) * unit); y >= last; y--) { this.row(y); }
    Blaze.over(this.rgba, of.sheet, of.fires);
    this.standing.over(this.rgba);
    for (const { open, mouth, stopped, squares } of of.plan.ways) {
      if (open !== undefined && !mouth && !stopped) { this.fade(squares.at(-1)!, open); }
    }
  }
  // A way that goes on to what is not known goes off into the dark over its last square, walls and all, and the rock
  // about its end with it, less and less.
  private fade(square: number, side: Side): void {
    const { rgba, of: { plan, sheet: { unit, wide, tall, from, wall } } } = this,
      [ex, ey] = [Ground.dx[side], Ground.dy[side]], far = 3;
    const x = square % plan.width - from.left + 0.5, y = Math.floor(square / plan.width) - from.top + 0.5;
    for (let j = Math.max(0, Math.round((y - far - 1) * unit)); j < Math.min(tall, Math.round((y + far) * unit)); j++) {
      for (let i = Math.max(0, Math.round((x - far) * unit)); i < Math.min(wide, Math.round((x + far) * unit)); i++) {
        // Walls stand over where they are, so that the middle of the way as it is drawn is a little higher.
        const [u, v] = [(i + 0.5) / unit - x, (j + 0.5) / unit - y],
          on = ex ? u * ex : ey > 0 ? v : -v - wall.tall * 0.4;
        const aside = Math.max(0, Math.abs(ex ? v + wall.tall / 2 : u) - (ex ? 1.5 : 0.95)),
          past = Math.max(0, on - 1), q = (j * wide + i) * 4 + 3;
        const by = Math.min(1, Math.hypot(aside, past) / 1.5), dark = Math.min(1, Math.max(0, (on + 0.5) / 0.9));
        // Another room's wall that comes so near is left as it is.
        const share = rgba[q] === Raised.outer ? this.ends(ex ? v : aside, on)
          : rgba[q]! < 255 ? (1 - by) ** 0.8 : aside || on > 1.7 ? 0 : 1;
        rgba[q]! *= 1 - dark * share;
      }
    }
  }
  // How much of a face goes with the way it is under.
  private ends(aside: number, on: number): number { return aside < 2.3 && on < 2.3 ? 1 : 0; }
  private row(y: number): void {
    const { rows, grains, of: { sheet: { wide, open }, walls, things, land, outside: { low, cast } } } = this;
    for (const kind of ['mid', 'great', 'fine'] as const) { this.of.sheet.grain(grains[kind], y, rows[kind]); }
    this.lighten(y);
    const faces = things.surfaces?.get(y);
    if (faces) { this.faces(faces, y); }
    const close = this.light.close.read(y);
    cast.read(y);
    this.standing.draw(y, this.top, x => this.on(x));
    for (let x = this.from, s = y * wide + x; x < this.to; x++, s++) {
      if (walls.far.at[s]! >= this.dark && !(land && (land.solid[s]! > 0 || things.paint[s * 4 + 3]))) { continue; }
      const last = this.rgba[s * 4 + 3] ? y - 1 : y;
      if (last === y && y < this.top[x]!) {
        if (low[s]) { this.outer(s * 4, x, low[s]!); } else { this.ground(s, x, open.at[s]!, close[x]!); }
        if (low[s]) { this.pane(s * 4, s - low[s]! * wide, x, low[s]!); }
        if (low[s] && land?.whole) { this.drifted(s, x, low[s]!); }
      }
      const wall = walls.high[s]!, thing = things.paint[s * 4 + 3]! > 0.5 ? things.high[s]! * Raised.over : 0;
      if (thing > wall && (open.at[s]! > 0.5 || (land && !wall) || thing > 0.88 * this.of.sheet.unit)) {
        if (!this.standing.under[s]) { this.thing(s, [x, y], Math.max(1, Math.round(thing)), last); }
      } else if (wall) { this.wall(s, [x, y], wall, last); }
    }
  }
  // Whether the sun of a window may come there, and that sun on a thing of some colour, turned so much to it, so many
  // points over the floor. more: how much softer it is there than on a floor.
  private sunned(x: number): boolean { return this.sun > 0 && (this.of.glass?.mask[x] ?? 0) > 0.5; }
  // held: how much of the strongest light it takes no more of, as wood does, so that it stays wood.
  private shone(q: number, colour: Colour, much: number, [x, y, high, more, held = 0]: readonly number[]): void {
    const { rgba, beam, of: { glass, sheet: { unit } } } = this;
    this.spot[0] = (x! + 0.5) / unit; this.spot[1] = (y! + 0.5) / unit; beam.fill(0);
    glass!.fallen(this.spot, high! / unit / Raised.over, beam, more);
    if (beam[0] + beam[1] + beam[2] < 0.002) { return; }
    GlassLight.fuller(beam);
    const most = Math.max(beam[0], beam[1], beam[2]) * much;
    for (let k = 0, by = much * this.sun / (1 + held * most); k < 3; k++) {
      const light = beam[k]! * by * ((held ? 0.01 : 0.04) + Power.up.of(colour[k]! / 255));
      rgba[q + k] = 255 * Power.down.of(Power.up.of(rgba[q + k]! / 255) + light);
    }
  }
  private faces(row: number[], at: number): void {
    const { rgba, of: { sheet: { wide } } } = this;
    for (let i = 0; i < row.length; i += 6) {
      const x = row[i]!, y = row[i + 1]!, q = (y * wide + x) * 4;
      if (rgba[q + 3]) { continue; }
      const light = this.on(x), sun = row[i + 5]!;
      for (let j = 0; j < 3; j++) { rgba[q + j] = row[i + j + 2]! * (sun < 0 ? 1 : light[j]!); }
      rgba[q + 3] = 255;
      if (sun <= 0 || !this.sunned(x)) { continue; }
      this.shone(q, [row[i + 2]!, row[i + 3]!, row[i + 4]!], sun, [x, at, at - y, 0.9, 5]);
    }
  }
  private lighten(y: number): void {
    const { light, lit, wallLit, of: { sheet: { wide, open, stone: { air, lamp } }, shade, land,
      walls: { high, far: { at: far } } } } = this, { lantern } = Raised;
    const [a, b, c, d] = [light.lamps.read(y), light.here.read(y), light.wallLamps.read(y), light.wallHere.read(y)];
    const { at: floor } = open, { at: cast } = shade.cast, { band, rooms } = this;
    rooms.read(y);
    const { sky } = this.of, { night } = OpenSky;
    sky?.read(y);
    for (const { light: moon } of this.moon) { moon.read(y); }
    for (let x = this.from, s = y * wide + x; x < this.to; x++, s++) {
      // The floor has its own light, a wall what comes to it, and a thing the more of the two.
      const thing = this.of.things.high[s]! > 0, under = floor[s]! > 0;
      if (!under && !high[s] && far[s]! > band && !(land && thing)) { continue; }
      if (under || thing) {
        const out = sky ? sky.row[x]! : 0;
        const dark = (1 - (0.6 + OpenSky.cast * out) * cast[s]!) * rooms.floor[x]!;
        for (let i = 0, p = x * 3; i < 3; i++, p++) {
          lit[p] = (air[i]! + (night[i]! - air[i]!) * out) * dark + a[x]! * lamp[i]! + b[x]! * lantern[i]!;
          for (const { light: { row }, colour } of this.moon) { lit[p] = lit[p]! + row[x]! * colour[i]!; }
          lit[p] = Raised.eased(lit[p]!) * (under || !land ? 1 : land.light(s));
        }
      }
      if (under && !thing && !high[s]) { continue; }
      const out = sky ? sky.row[x]! : 0;
      for (let i = 0, p = x * 3; i < 3; i++, p++) {
        const about = (air[i]! + (night[i]! - air[i]!) * out) * rooms.wall[x]!;
        wallLit[p] = Raised.eased(about + c[x]! * lamp[i]! + d[x]! * lantern[i]!);
      }
    }
    if (this.of.glass) { this.glazed(y, this.of.glass); }
  }
  // The same in a room that its windows light.
  private glazed(y: number, glass: GlassLight): void {
    const { light, lit, wallLit, rooms, sun: day, of: { sheet, things, walls, shade: { cast } } } = this;
    const { lantern } = Raised, { mask, pool, round, shaded } = glass, { wide, unit, stone: { lamp } } = sheet;
    const { lamps, here, wallLamps, wallHere } = light, { air: dim } = glass;
    if (!glass.read(y)) { return; }
    for (let x = this.from, s = y * wide + x; x < this.to; x++, s++) {
      const much = mask[x]!;
      if (much < 0.004) { continue; }
      const tall = things.high[s]!, bare = !walls.high[s] && !tall;
      const dark = Power.up.of((1 - 0.6 * cast.at[s]!) * rooms.floor[x]!);
      const wall = bare ? 0 : Power.up.of(rooms.wall[x]!);
      const fire = lamps.row[x]!, carried = here.row[x]! * shaded;
      const by = tall > unit / 10 && things.paint[s * 4 + 3]! > 0.5 ? 0 : day;
      for (let k = 0, p = x * 3; k < 3; k++, p++) {
        const about = day * round[k]![x]!, sun = about * 0.3 + by * pool[k]![x]!;
        const own = GlassLight.sum(dim[k]! * dark + sun, fire * lamp[k]! + carried * lantern[k]!);
        lit[p] = lit[p]! * (1 - much) + much * own;
        if (bare) { continue; }
        const near = wallLamps.row[x]! * lamp[k]! + wallHere.row[x]! * lantern[k]! * shaded;
        wallLit[p] = wallLit[p]! * (1 - much) + much * GlassLight.sum(dim[k]! * wall + about * 0.5, near);
      }
    }
  }
  // Strong light is held back, so that nothing pale goes white in it.
  static eased(light: number): number { return light <= 1 ? light : 1 + 0.75 * (light - 1) / (light - 0.1); }
  // The floor where it is open, and the rock going off into the dark.
  private ground(s: number, x: number, open: number, close: number): void {
    const { rgba, rows, lit, of: { stone, shade, walls, outside, land, sheet: { unit, stone: { rock } } } } = this,
      p = s * 4;
    if (land?.whole && open < 1) { this.about(s, x, open, land); return; }
    const { glass } = this.of, lying = glass && glass.mask[x]! > 0.5 ? glass.pool : undefined;
    const far = walls.far.at[s]! / unit, soft = shade.soft.at[s]!;
    const fall = open >= 1 ? 1 : this.aloft ? 0 : Math.max(Raised.falls(1 - far / 2.6),
      Math.min(1, close * 3.2) * 0.34 * Math.max(0, 1 - far / Walls.seen));
    const deep = fall * (0.8 + 0.2 * (rows.mid[x]! + rows.great[x]!)) * (1 - open), all = Math.min(1, open + deep);
    const dim = 0.5 - 0.31 * outside.cast.row[x]!, seen = land ? land.solid[s]! * (1 - open) : 0;
    if (all > 0.004) {
      for (let i = 0; i < 3; i++) {
        rgba[p + i] = (stone[s * 3 + i]! * lit[x * 3 + i]! * soft * open + rock[i]! * dim * (all - open)) / all;
      }
      rgba[p + 3] = all * 255 < Raised.outer - 0.5 ? all * 255 : 255;
      // Whatever lies there, a little of the sun goes up from the face of it, and not out of its own colour.
      for (let i = 0, by = 0.035 * open * this.sun; lying && i < 3; i++) {
        if (lying[i]![x]! * by < 0.0004) { continue; }
        rgba[p + i] = 255 * Power.down.of(Power.up.of(rgba[p + i]! / 255) + lying[i]![x]! * by);
      }
    }
    if (seen) { this.seen(s, seen, land!); }
  }
  // The land as it is seen out of a door, over the dark.
  private seen(s: number, much: number, { rgb }: Land): void {
    const { rgba } = this, p = s * 4, was = rgba[p + 3]! / 255 * (1 - much), all = was + much;
    for (let i = 0; i < 3; i++) { rgba[p + i] = (rgba[p + i]! * was + rgb[s * 3 + i]! * much) / all; }
    rgba[p + 3] = all * 255 < Raised.outer - 0.5 ? all * 255 : 255;
  }
  // The land outside, and the shadow of the building on it.
  private about(s: number, x: number, open: number, { rgb, solid }: Land): void {
    const { rgba, lit, of: { stone, shade, outside } } = this, p = s * 4, much = solid[s]! * (1 - open),
      all = open + much;
    if (all <= 0.004) { return; }
    const soft = shade.soft.at[s]!, dim = (1 - 0.62 * outside.cast.row[x]!) * (open ? 1 : soft);
    for (let i = 0; i < 3; i++) {
      rgba[p + i] = (stone[s * 3 + i]! * lit[x * 3 + i]! * soft * open + rgb[s * 3 + i]! * dim * much) / all;
    }
    rgba[p + 3] = all * 255 < Raised.outer - 0.5 ? all * 255 : 255;
  }
  // The land comes up about the foot of a wall that stands in it.
  private drifted(s: number, x: number, below: number): void {
    const { rgba, rows, of: { land, outside: { deep } } } = this, q = s * 4, { rgb } = land!;
    const over = Math.min(1, Math.max(0, (below / deep - 0.62 + 0.5 * (rows.mid[x]! - 0.5)) * 4));
    if (over <= 0) { return; }
    for (let i = 0; i < 3; i++) { rgba[q + i] = rgba[q + i]! * (1 - over) + rgb[s * 3 + i]! * 0.5 * over; }
  }
  // The face of a wall that has nothing before it, so far down from the ground it stands on, or up from it, which is
  // less than nothing: in courses, going down out of the light to its foot. lip: just under the top of it.
  private outer(q: number, x: number, below: number, lip = false): void {
    const { rgba, rows, cut, of: { land, outside: { deep }, sheet: { unit, cave, stone: { face } } } } = this;
    const down = Math.max(0, below + cut) / (deep + cut), course = Math.max(3, Math.floor(unit * 0.34));
    const tone = (land?.whole ? 1.06 - 0.3 * down : 1.06 - 0.8 * down ** 1.3) * (lip ? 1.25 : 1) * (0.86
      + 0.28 * rows.fine[x]!)
      * (cave ? 0.85 + 0.3 * rows.mid[x]! : this.brick(x, below + course * 8, course, 0.72));
    const without = land?.whole || this.aloft ? Raised.open : Raised.without;
    const shut = 1 - 0.42 * (this.of.glass?.mask[x] ?? 0);
    for (let i = 0; i < 3; i++) { rgba[q + i] = face[i]! * tone * without[i]! * shut; }
    rgba[q + 3] = Raised.outer;
  }
  // The joints between the stones of a wall: at the foot of each course, and between one stone and the next in it.
  private brick(x: number, z: number, course: number, joint: number): number {
    const { unit, off } = this.of.sheet, lay = Math.floor((z - 1) / course);
    return ((x + off[0] + lay * Math.floor(unit * 0.45)) % Math.floor(unit * 0.9) < Math.max(1, unit / 20) ? 0.72 : 1)
      * ((z - 1) % course === 0 ? joint : 1);
  }
  // From 1 to nothing, quickly and then slowly.
  private static falls(near: number): number { return near <= 0 ? 0 : near * (0.3 + 0.7 * near); }
  private put(q: number, r: number, g: number, b: number): void {
    const { rgba } = this;
    rgba[q] = r; rgba[q + 1] = g; rgba[q + 2] = b; rgba[q + 3] = 255;
  }
  // The windows that are seen from without.
  private pane(q: number, wall: number, x: number, below: number): void {
    const { cut, rgba, of: { panes, sheet: { unit }, outside: { deep } } } = this;
    if (panes?.jewelled(wall)) {
      if (!panes.dark(wall, x, [(deep - below) / unit, (deep + cut) / unit])) { return; }
    } else if (!panes?.outside(wall, x, (below + cut) / (deep + cut))) { return; }
    rgba[q] = panes.rgb[0]!; rgba[q + 1] = panes.rgb[1]!; rgba[q + 2] = panes.rgb[2]!;
  }
  private wall(s: number, [x, y]: readonly [number, number], high: number, last: number): void {
    const { top, rows, wallLit,
      of: { walls, house, panes, sheet: { wide, unit, open, cave, wall: { tall }, stone, plan: { shapes } } } } = this;
    const from = Math.max(0, y - high), under = y + 1 < walls.far.tall ? walls.high[s + wide]! : 0;
    // Where it slopes, the top of it is seen and no face.
    const slope = under ? Math.min(6, Math.abs(high - under)) : 0,
      course = Math.max(3, Math.floor(unit * tall / 3));
    // It is seen from without where no floor is before it.
    const without = !walls.pier?.[s] && (walls.before[s] || (!under && (open.at[s + wide] ?? 0) <= 0.5));
    const jewelled = panes?.jewelled(s), glass = panes !== undefined && !jewelled && (panes.side(s) ?? 3) !== 3;
    const shut = (1 - 0.62 * (this.of.glass?.mask[x] ?? 0))
      * (1 - 0.48 * (this.of.sky?.row[x] ?? 0));
    const above = s >= wide ? open.at[s - wide]! : 0, lip = 1 + 0.35 * Math.max(0, above - open.at[s]!);
    const own = this.rooms.faces[Math.floor(x / unit)], face = own?.face ?? stone.face;
    const rim = walls.pier?.[s] ? walls.rim!.at : undefined, { walk } = walls, rock = OpenSky.tops(stone.rock, shapes);
    const grain = rows.mid[x]! * 0.5 + rows.great[x]! * 0.5, rough = 0.84 + 0.3 * rows.fine[x]!;
    for (let k = Math.min(last, top[x]! - 1); k >= from; k--) {
      if (k < y && this.rgba[(k * wide + x) * 4 + 3]) { continue; }
      const z = y - k, q = (k * wide + x) * 4, l = x * 3;
      if (high - z <= slope) {
        if (glass || jewelled && panes!.cut(s)) {
          if (glass) { panes!.above(s); }
          this.put(q, panes!.rgb[0]!, panes!.rgb[1]!, panes!.rgb[2]!);
          continue;
        }
        if (walk?.at[s]) { this.paving(q, [x, y], walk.at[s]!); continue; }
        const pale = rim ? 0.5 + 0.42 * rim[s]! * (0.55 + 0.9 * rows.mid[x]!) : 1;
        const tone = (1.18 + 0.28 * grain) * lip * shut * pale;
        this.put(q, rock[0] * tone * (0.72 + 0.28 * wallLit[l]!), rock[1] * tone * (0.72 + 0.28 * wallLit[l + 1]!),
          rock[2] * tone * (0.72 + 0.28 * wallLit[l + 2]!));
        continue;
      }
      if (without) {
        this.outer(q, x, 1 - z, high - z <= slope + unit / 12);
        this.pane(q, s, x, 1 - z);
        continue;
      }
      const pane = panes?.inside(s, x, z / high);
      if (pane && panes!.glows) { this.put(q, panes!.rgb[0]!, panes!.rgb[1]!, panes!.rgb[2]!); continue; }
      if (house || pane) {
        if (!pane) { house!.inside(s, x, z / high); }
        const dim = 0.96 * (0.5 + 0.5 * Math.min(1, z * 1.6 / (unit * tall))), [r, g, b] = (pane ? panes : house)!.rgb;
        if (jewelled) { this.glass(q, [s, x, z], dim, [r!, g!, b!]); continue; }
        this.put(q, r! * dim * wallLit[l]!, g! * dim * wallLit[l + 1]!, b! * dim * wallLit[l + 2]!);
        continue;
      }
      const boulder = rim && shapes?.monoliths ? this.boulder(x, k) : 0;
      const brick = cave || boulder ? 1 : own?.plain ? RoomRow.plaster(z / high) : this.brick(x, z, course, 0.74);
      const tone = 0.86 * (boulder || rough) * brick * (0.46 + 0.54 * Math.min(1, z * 1.25 / (unit * tall)));
      if (jewelled) { this.glass(q, [s, x, z], tone, face); continue; }
      this.put(q, face[0] * tone * wallLit[l]!, face[1] * tone * wallLit[l + 1]!, face[2] * tone * wallLit[l + 2]!);
    }
    top[x] = Math.min(top[x]!, from);
  }
  // The top of a wall that is walked on, under the moon as an arch is: flags, and about them the top of a low wall,
  // which is paler and throws a line of shadow in.
  private paving(q: number, [x, y]: Point, near: number): void {
    const { rows, of: { sheet: { unit, from, stone: { rock: [r, g, b] } } } } = this, edge = Walls.edge * unit;
    const tone = (0.84 + 0.24 * rows.fine[x]! + 0.12 * rows.great[x]!) * (near < edge - 1 ? 1.12
      : near < edge + 1 ? 0.5 : 0.8 * FloorStone.paved([x / unit + from.left, y / unit + from.top], 1.2 / unit));
    this.put(q, r * OpenSky.night[0] * tone, g * OpenSky.night[1] * tone, b * OpenSky.night[2] * tone);
  }
  // The side of one great stone, pitted and streaked.
  private boulder(x: number, y: number): number {
    const { grains: { fine }, pits, of: { sheet: { off: [ox, oy] } } } = this;
    return 0.66 + 0.5 * pits.point(x + ox, y + oy) + 0.16 * fine.point(x + ox, y + oy);
  }
  // A wall with coloured glass in it: the glass, the stone cut back to it, which takes its colour, and its light on the
  // wall beside it and below.
  private glass(q: number, [s, x, z]: readonly [number, number, number], tone: number, face: Colour): void {
    const { wallLit, of: { glass, panes, sheet: { unit } } } = this, { on, along } = panes!.place(s, x);
    const { bay, panel } = glass!.seen.get(on)!, up = (z - 0.5) / unit, clear = panel.clear(along, up), day = this.sun;
    const rgb: Rgb = [0, 0, 0], spill: Rgb = [0, 0, 0], by = bay.by(along), right = along > by.at;
    const seen = GlassLight.still + (1 - GlassLight.still) * day;
    panel.read([along, up], -1, rgb, seen); panel.read([along, up], 0, rgb, 0.34 * seen);
    const foot = up < by.sill && Math.abs(along - by.at) < by.wide / 2 + Bay.splay;
    const cut = Math.max(0, 1 + Math.min(0, panel.near(along, up)) / Bay.splay / (foot ? 1.5 : 1));
    for (let k = 1; clear < 1 && k < 3; k++) { panel.read([along, up + 0.24 * k - 0.14], 1, spill, day / k); }
    for (let k = 0; k < 3; k++) {
      // The stone is cut slanting: dark on the left, where no light comes to it, and light on the right and
      // at its foot.
      const stone = (face[k]! / 255 * tone * (1 - (right ? 0.3 : 0.62) * cut) * wallLit[x * 3 + k]!) ** 2.2
        + spill[k]! * (0.2 + (foot ? 2.6 : right ? 1.9 : 0.5) * cut ** 1.5);
      this.rgba[q + k] = 255 * GlassLight.screen(rgb[k]! * 1.25 * clear + stone * (1 - clear));
    }
    this.rgba[q + 3] = 255;
  }
  // How light a thing is so far down from its top, as high as it is and turned so much to the light: its top, then
  // where it slopes, and then its side.
  static toned(down: number, { side, slope, high, rough }: Record<'side' | 'slope' | 'high' | 'rough',
    number>): number {
    return down <= 0 || (down === 1 && slope === 1) ? rough * (slope > 1 ? 1 + 0.3 * side : 1.08)
      : down <= slope ? rough * (0.92 + 0.42 * side) : (0.8 + 0.36 * side) * (1 - 0.4 * down / high);
  }
  // The light on a thing that stands at a point of the row in hand: the floor's, or a wall's where that is more.
  private on(x: number): Colour {
    const { lit, wallLit } = this, l = x * 3;
    return [Math.max(lit[l]!, wallLit[l]! * 0.8), Math.max(lit[l + 1]!, wallLit[l + 1]! * 0.8),
      Math.max(lit[l + 2]!, wallLit[l + 2]! * 0.8)];
  }
  private thing(s: number, [x, y]: readonly [number, number], high: number, last: number): void {
    const { top, rows, turned, of: { things: { paint, glow, high: tall },
      sheet: { wide, unit } } } = this, p = s * 4;
    const from = Math.max(0, y - high), reach = Math.max(1, Math.round(unit / 8)), rough = 0.94 + 0.14 * rows.fine[x]!;
    const side = Math.min(1, Math.max(-1, (turned.at[s + (x + reach < wide ? reach : 0)]!
      - turned.at[s - (x >= reach ? reach : 0)]!) * 1.2));
    // Where it narrows as it goes up, it is seen from above and from the side at once.
    const under = paint[p + wide * 4 + 3]! > 0.5 ? tall[s + wide]! * Raised.over : high,
      slope = Math.min(unit / 4, Math.ceil(Math.max(0, high - under)));
    const [r, g, b] = [paint[p]!, paint[p + 1]!, paint[p + 2]!], fire = glow[s];
    const [lr, lg, lb] = fire ? [1, 1, 1] : this.on(x), sunned = this.sunned(x) && !fire;
    const depth = this.of.things.thickness?.[s] ?? 0;
    const bottom = depth ? Math.min(y, from + depth - 1) : y;
    for (let k = Math.min(bottom, last, top[x]! - 1); k >= from; k--) {
      if (k < y && this.rgba[(k * wide + x) * 4 + 3]) { continue; }
      const up = k - from, q = (k * wide + x) * 4;
      const tone = fire ? 1 - 0.3 * up / high : Raised.toned(up, { side, slope, high, rough });
      this.put(q, r * tone * lr, g * tone * lg, b * tone * lb);
      if (sunned) {
        const top = up <= slope;
        this.shone(q, [r * tone, g * tone, b * tone], top ? 0.8 : Math.max(0.05, 0.14 + 0.8 * side),
          [x, y, high - up, top ? 2.4 : 1.4]);
      }
    }
    if (bottom === y) { top[x] = Math.min(top[x]!, from); }
  }
}
