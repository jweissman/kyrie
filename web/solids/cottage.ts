import type { House } from '../../src/topology/village/wending-plan';
import { Squares, type Rect } from '../../src/topology/city/squares';
import { SolidStair } from './solid-stair';
import type { Finish, SolidStuff, U, V } from './solid-types';
import type { Solids } from './solids';

// How a house of the country is built: its walls, and whether posts and beams are seen in them; its roof; where smoke
// goes out, and how far up that is; and whether it has shutters.
export interface Build { walls: SolidStuff; shade?: number; framed?: true; roof: SolidStuff;
  stack?: readonly [x: number, y: number];
  shutters?: number; steep?: number }

// How a roof lies: which way its ridge goes, from where to where and along what line; and of a slope of it, how far out
// it goes, how far down, and how long it is.
interface Lies { level: boolean; from: number; to: number; mid: number; run: number; drop: number; slope: number }

// A house that is whole from every side and can be stood in: four walls with their doors and windows, a roof that comes
// out over them, the floors inside, and a stair.
export class Cottage {
  // How high a storey is from floor to floor, a door, and how thick a wall is that stands in the middle of its square.
  private static readonly storey = 3;
  private static readonly door = 2.25;
  private static readonly thick = 0.5;
  private static readonly eaves = 0.75;
  constructor(private readonly of: Solids, private readonly house: House, private readonly build: Build) {}
  // How high its walls go, and how high its ridge is over those.
  get top(): number { return this.house.floors === 2 ? 5.5 : 2.75; }
  private get steep(): number { return this.build.steep ?? 0.95; }
  get rise(): number { const [, , w, h] = this.house.at; return ((this.house.ridge === 'east' ? h : w) / 2 - 0.25) * this.steep; }
  put(): void {
    this.sides(); this.roof(); this.floors();
    for (const [nth, all] of [this.house.inner ?? [], this.house.above ?? []].entries()) { this.parts(all,
      nth * Cottage.storey); }
    if (this.house.stair) {
      const { at, up } = this.house.stair;
      new SolidStair(this.of, { at, from: 0, rise: Cottage.storey, up, many: 12, look: { stuff: 'wood', shade: 1, round: 0.02 } }).steps();
    }
    if (this.build.stack) { this.stack(this.build.stack); }
  }
  private get look(): Finish {
    const { walls: stuff, shade = 1 } = this.build;
    return { stuff, shade, round: 0.03, rough: 0.02, fine: 1.2 };
  }
  // Each wall between its corners, by the doors in it.
  private sides(): void {
    const { at: [l, t, w, h], doors = [], floors, ridge } = this.house, half = 0.5;
    for (const [level, y, out] of [[true, t + half, -1], [true, t + h - half, 1], [false, l + half, -1],
      [false, l + w - half, 1]] as const) {
      const [from, to] = level ? [l + half, l + w - half] : [t + half, t + h - half];
      const gaps = doors.filter(([a, b, c, d]) => level ? y > b && y < b + d && c > 0 : y > a && y < a + c)
        .map(([a, b, c, d]): U => level ? [a, a + c] : [b, b + d]).sort((a, b) => a[0] - b[0]);
      let at = from - 0.25;
      for (const [a, b] of [...gaps, [to + 0.25, to + 0.25] as const]) {
        this.wall({ level, y }, [at, a], [-0.25, this.top]);
        if (b > a) { this.wall({ level, y }, [a, b], [Cottage.door, this.top]); this.door({ level, y, out }, [a, b]); }
        at = b;
      }
      for (let floor = 0; floor < floors; floor++) { this.windows({ level, y, out }, [from, to], floor ? [] : gaps,
        floor); }
      if (this.build.framed) { this.frame({ level, y, out }, [from, to], gaps); }
      if (level === (ridge === 'south')) { this.gable({ level, y }, (from + to) / 2, (to - from) / 2 + 0.25); }
    }
  }
  private static at(level: boolean, along: number, aside: number, z: number): V { return level ? [along, aside, z]
    : [aside, along, z]; }
  private wall({ level, y }: { level: boolean; y: number }, [a, b]: U, [low, high]: U): void {
    if (b - a < 0.02) { return; }
    this.of.piece({ ...this.look, at: Cottage.at(level, (a + b) / 2, y, (low + high) / 2),
      half: Cottage.at(level, (b - a) / 2, Cottage.thick / 2, (high - low) / 2) });
  }
  private gable({ level, y }: { level: boolean; y: number }, middle: number, half: number): void {
    const { rise, top } = this;
    this.of.piece({ ...this.look, at: Cottage.at(level, middle, y, top + rise / 2), half: [half, Cottage.thick / 2,
      rise / 2],
      taper: 0.985, round: 0, ...!level && { ways: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]] } });
  }
  // Its jambs and its lintel, and the leaf standing open against the wall within.
  private door({ level, y, out }: { level: boolean; y: number; out: number }, [a, b]: U): void {
    const { of } = this, { door } = Cottage, wood = { stuff: 'wood', shade: 0.75, round: 0.03 } as const;
    for (const x of [a + 0.08, b - 0.08]) { of.piece({ ...wood, at: Cottage.at(level, x, y, door / 2),
      half: Cottage.at(level, 0.1, 0.31, door / 2) }); }
    of.piece({ ...wood, at: Cottage.at(level, (a + b) / 2, y, door + 0.08), half: Cottage.at(level, (b - a) / 2 + 0.2,
      0.33, 0.12) });
    of.piece({ at: Cottage.at(level, (a + b) / 2, y + out * 0.1, -0.03), half: Cottage.at(level, (b - a) / 2, 0.5, 0.06), stuff: 'paving', round: 0.04 });
    if (this.house.shut) {
      of.piece({ ...wood, shade: 0.9, at: Cottage.at(level, (a + b) / 2, y, door / 2), half: Cottage.at(level,
        (b - a) / 2, 0.06, door / 2) });
      return;
    }
    of.piece({ ...wood, shade: 0.9, at: Cottage.at(level, a - (b - a) / 2 - 0.05, y - out * 0.31, door / 2),
      half: Cottage.at(level, (b - a) / 2, 0.05, door / 2 - 0.03) });
  }
  private windows({ level, y, out }: { level: boolean; y: number; out: number }, [from, to]: U, gaps: readonly U[],
    floor: number): void {
    const { of } = this, many = Math.max(1, Math.round((to - from) / 3.6)), z = floor * Cottage.storey + 1.5;
    for (let i = 0; i < many; i++) {
      const x = from + (to - from) * (i + 0.5) / many;
      if (gaps.some(([a, b]) => x > a - 0.9 && x < b + 0.9)) { continue; }
      const wood = { stuff: 'wood', shade: 0.8, round: 0, fine: 9 } as const, hue = this.build.shutters;
      of.piece({ at: Cottage.at(level, x, y, z), half: Cottage.at(level, 0.42, 0.27, 0.45), stuff: 'pane', round: 0, cast: false });
      for (const side of [-1, 1]) {
        const face = y + side * 0.28;
        for (const s of [-1, 1]) { of.piece({ ...wood, at: Cottage.at(level, x + s * 0.45, face, z),
          half: Cottage.at(level, 0.05, 0.04, 0.5) }); }
        for (const s of [-0.48, 0, 0.48]) { of.piece({ ...wood, at: Cottage.at(level, x, face, z + s),
          half: Cottage.at(level, 0.46, 0.04, s ? 0.05 : 0.025) }); }
        if (side !== out || !hue) { continue; }
        for (const s of [-1, 1]) { of.piece({ ...wood, shade: hue, at: Cottage.at(level, x + s * 0.76, y + out * 0.29,
          z), half: Cottage.at(level, 0.24, 0.035, 0.5) }); }
      }
    }
  }
  private frame({ level, y, out }: { level: boolean; y: number; out: number }, [from, to]: U,
    gaps: readonly U[]): void {
    const { of, top } = this, face = y + out * 0.27, wood = { stuff: 'wood', shade: 0.55, round: 0.02 } as const;
    for (const z of [0.12, ...this.house.floors === 2 ? [2.85] : [], top - 0.1]) {
      for (const [a, b] of z < 1 && gaps[0] ? [[from, gaps[0][0]], [gaps[0][1], to]] as const : [[from, to]] as const) {
        of.beam(Cottage.at(level, a - 0.25, face, z), Cottage.at(level, b + 0.25, face, z), [0.1, 0.24], wood);
      }
    }
    for (let x = from, i = 0; x <= to + 0.01; x += (to - from) / Math.max(2, Math.round((to - from) / 1.8)), i++) {
      if (gaps.some(([a, b]) => x > a - 0.1 && x < b + 0.1)) { continue; }
      of.beam(Cottage.at(level, x, face, 0), Cottage.at(level, x, face, top), [0.18, 0.09], wood);
    }
  }
  // Two slopes from the ridge to the eaves, of slates in rows or of thatch, and the ridge itself; and what bears them.
  private roof(): void {
    const { of, rise, top, build: { roof: stuff } } = this, { at: [l, t, w, h], ridge } = this.house;
    const level = ridge === 'east';
    const [from, to, half, mid] = level ? [l, l + w, h / 2 - 0.25, t + h / 2] : [t, t + h, w / 2 - 0.25, l + w / 2];
    const run = half + Cottage.eaves, drop = run * this.steep, high = top + rise;
    const lies: Lies = { level, from, to, mid, run, drop, slope: Math.hypot(run, drop) };
    for (const side of [-1, 1]) { if (stuff === 'slate') { this.slates(lies, side); } else { this.thatch(lies, side); } }
    const thick = stuff === 'slate' ? 0.07 : 0.2, wide: U = stuff === 'slate' ? [0.5, 0.3] : [0.34, 0.2];
    const ridged = [from - 0.45, to + 0.45].map(x => Cottage.at(level, x, mid, high + thick * 1.1));
    of.beam(ridged[0]!, ridged[1]!, wide, { stuff, shade: stuff === 'slate' ? 0.6 : 0.85, round: 0.1 });
    for (let x = from + 0.5; x < to; x += 2.2) {
      for (const side of [-1, 1]) {
        const foot = Cottage.at(level, x, mid + side * (half + 0.3), top - 0.35);
        of.beam(Cottage.at(level, x, mid, high - 0.1), foot, [0.14, 0.18], { stuff: 'wood', shade: 0.6 });
      }
      of.beam(Cottage.at(level, x, mid - half, top), Cottage.at(level, x, mid + half, top), [0.16, 0.2],
        { stuff: 'wood', shade: 0.6 });
    }
  }
  // A piece on a slope: how far along the ridge its middle is, how far down the slope it goes from and to, and how
  // high over the slope its two faces are.
  private on({ level, mid, run, drop, slope }: Lies, side: number, [x, wide, a, b, low, high]: readonly number[],
    look: Finish): void {
    const { of, rise, top } = this, c = run / slope, s = drop / slope, far = (a! + b!) / 2, over = (low! + high!) / 2;
    const ways = [Cottage.at(level, 1, 0, 0), Cottage.at(level, 0, side * c, -s),
      Cottage.at(level, 0, side * s, c)] as const;
    of.piece({ ...look, at: Cottage.at(level, x!, mid + side * (c * far + s * over), top + rise - s * far + c * over),
      half: [wide! / 2, (b! - a!) / 2, (high! - low!) / 2], ways });
  }
  private slates(lies: Lies, side: number): void {
    const { from, to, slope } = lies, { chance: r } = this.of, long = to - from + 0.8;
    const many = Math.ceil(long / 1.1), wide = long / many;
    for (let i = 0; i < many; i++) {
      for (let n = 0; n < 7; n++) {
        const thick = 0.07 * r.of(0.96, 1.06);
        const rows = [slope * n / 7 - 0.05, slope * (n + 1) / 7 + 0.05, 0.04 - thick, 0.04 + thick];
        this.on(lies, side, [from - 0.4 + wide * (i + 0.5), wide + 0.01, ...rows],
          { stuff: 'slate', round: 0.035, rough: 0.03, fine: 2.6, shade: 1.25 * r.of(0.9, 1.1) });
      }
    }
  }
  // Thatch is one thing from gable to gable; over its ridge a second coat is laid, cut in points, and two rods of hazel
  // hold that down.
  private thatch(lies: Lies, side: number): void {
    const { from, to, slope } = lies, { chance: r } = this.of, long = to - from + 0.8;
    const many = Math.ceil(long / 3), wide = long / many;
    for (let i = 0; i < many; i++) {
      this.on(lies, side, [from - 0.4 + wide * (i + 0.5), wide + 0.02, -0.05, slope + 0.05, -0.05, 0.34], { stuff: 'thatch', round: i && i < many - 1 ? 0 : 0.06, rough: 0.02, fine: 4 });
    }
    const cuts = Math.round(long / 0.62), each = long / cuts;
    for (let i = 0; i < cuts; i++) {
      this.on(lies, side, [from - 0.4 + each * (i + 0.5), each + 0.01, 0, i % 2 ? 0.95 : 1.2, 0.3, 0.44], { stuff: 'thatch', round: 0, fine: 9, shade: 1.12 * r.of(0.96, 1.04) });
    }
    for (const at of [0.35, 0.75]) { this.on(lies, side, [(from + to) / 2, long, at - 0.025, at + 0.025, 0.42, 0.47], { stuff: 'wood', fine: 9, round: 0, shade: 0.7 }); }
  }
  private floors(): void {
    const { of, of: { chance: r }, house: { at: [l, t, w, h], floors, stair }, build: { walls } } = this, stone = walls === 'wall';
    for (let x = l + 0.75; x < l + w - 0.76; x += 0.75) {
      const wide = Math.min(0.37, (l + w - 0.75 - x) / 2);
      for (let y = t + 0.75; y < t + h - 0.8; y += 2.5) {
        const long = Math.min(2.5, t + h - 0.75 - y) / 2;
        of.piece({ at: [x + wide, y + long, -0.05], half: [wide, long, 0.05], stuff: stone ? 'paving' : 'wood', round: 0, fine: 9, shade: r.of(0.85, 1.1) });
      }
    }
    if (floors < 2) { return; }
    const all = new Squares([100, 80], [[l + 1, t + 1, w - 2, h - 2]]).less(stair ? [stair.at] : []);
    for (const [x, y, a, b] of all.rects()) {
      of.piece({ at: [x + a / 2, y + b / 2, Cottage.storey - 0.2], half: [a / 2 + 0.02, b / 2 + 0.02, 0.12], stuff: 'wood', shade: 0.6, round: 0 });
      for (let i = 0; i < a / 0.5; i++) {
        of.piece({ at: [x + 0.25 + i * 0.5, y + b / 2, Cottage.storey - 0.04], half: [0.24, b / 2, 0.035], stuff: 'wood', round: 0, fine: 9, shade: r.of(0.85, 1.1) });
      }
    }
  }
  // Inner walls, which are of boards.
  private parts(all: readonly Rect[], up: number): void {
    for (const [x, y, w, h] of all) {
      this.of.piece({ at: [x + w / 2, y + h / 2, up + 1.35], half: [w > h ? w / 2 : 0.1, w > h ? 0.1 : h / 2, 1.37],
        stuff: this.build.walls, shade: this.build.shade ?? 1, round: 0.02 });
    }
  }
  // Over the hearth, and out through the roof.
  private stack([x, y]: U): void {
    const { of, top, rise } = this, look = { stuff: 'wall', shade: 0.9, round: 0.04, rough: 0.03, fine: 1 } as const, high = top + rise + 1;
    of.piece({ ...look, at: [x, y, (1.5 + high) / 2], half: [0.6, 0.55, (high - 1.5) / 2] });
    of.piece({ ...look, at: [x, y, high + 0.08], half: [0.7, 0.65, 0.1], shade: 1.1 });
  }
}
