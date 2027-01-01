import { Turned, type Brush, type Colour, type Point, type Strip } from 'kyr-cartographer';

// How far its wings go out to either side, and how far back the ends of them are, in squares; folded where not told.
type Wings = Point | undefined;

// A white dove seen from over it, its head to the east, turned every way; asleep, awake, and with its wings wide, half
// in and down, each of those a row of its own with its shadows under it.
export class DoveDrawn {
  private static readonly turns = 16;
  // Less than falls anywhere on a floor: white would be seen as one blank.
  private static readonly light: Colour = [0.84, 0.85, 0.9];
  private static readonly ink = { white: [236, 234, 228], wing: [188, 192, 204], dark: [134, 139, 156],
    bill: [214, 150, 110], eye: [40, 30, 34] } as const satisfies Record<string, Colour>;
  private static readonly poses: readonly (Wings | 'asleep')[] = ['asleep', undefined, [0.44, -0.1], [0.32, -0.2],
    [0.19, -0.24]];
  static strip(unit = 48): Strip {
    const rows = this.poses.map(pose => Turned.strip({ unit, turns: this.turns, reach: 0.46, high: 0.14,
      light: DoveDrawn.light }, on => { if (pose === 'asleep') { this.asleep(on); } else { this.bird(on, pose); } }));
    const [first] = rows as [Strip], rgba = new Uint8ClampedArray(first.rgba.length * rows.length);
    for (const [i, { rgba: row }] of rows.entries()) { rgba.set(row, i * row.length); }
    return { ...first, tall: first.tall * rows.length, rgba };
  }
  private static egg([x, y]: Point, [w, h]: Point): Point[] {
    return Array.from({ length: 20 }, (_, i): Point =>
      [x + w * Math.cos(i * Math.PI / 10), y + h * Math.sin(i * Math.PI / 10)]);
  }
  private static tail(on: Brush, out: number): void {
    const { ink } = this;
    on.shape([[-0.1, -0.05], [-0.1, 0.05], [-0.33, out], [-0.33, -out]], { colour: ink.wing, high: 0.03 });
    on.shape([[-0.29, -out * 0.9], [-0.29, out * 0.9], [-0.33, out], [-0.33, -out]], { colour: ink.dark, high: 0.03 });
  }
  // Round, and its head under its wing.
  private static asleep(on: Brush): void {
    const { ink } = this;
    this.tail(on, 0.045);
    on.shape(this.egg([0, 0], [0.19, 0.145]), { colour: ink.white, high: 0.12, to: 0.03 });
    for (const side of [-1, 1]) {
      on.shape(this.egg([-0.05, side * 0.085], [0.15, 0.05]), { colour: ink.wing, high: 0.11, to: 0.05 });
    }
    on.round(0.1, 0.02, 0.062, { colour: ink.white, high: 0.13, to: 0.1 });
  }
  private static bird(on: Brush, wings: Wings): void {
    const { ink } = this;
    this.tail(on, wings ? 0.1 : 0.045);
    if (wings) { for (const side of [-1, 1]) { this.wing(on, wings, side); } }
    on.shape(this.egg([0, 0], [0.18, wings ? 0.075 : 0.11]), { colour: ink.white, high: 0.1, to: 0.03 });
    for (const side of wings ? [] : [-1, 1]) {
      on.shape(this.egg([-0.06, side * 0.07], [0.15, 0.042]), { colour: ink.wing, high: 0.1, to: 0.05 });
    }
    on.round(0.19, 0, 0.055, { colour: ink.white, high: 0.11, to: 0.05 });
    on.shape([[0.235, -0.018], [0.285, 0], [0.235, 0.018]], { colour: ink.bill, high: 0.04 });
    for (const side of [-1, 1]) { on.round(0.205, side * 0.036, 0.012, { colour: ink.eye, high: 0.1 }); }
  }
  // Forward to the wrist and back to the point, its long feathers the darker.
  private static wing(on: Brush, [out, back]: Point, side: number): void {
    const { ink } = this, mid = out * 0.52;
    on.shape([[0.1, side * 0.03], [0.13, side * mid], [back + 0.05, side * out], [back - 0.02, side * out * 0.94],
      [-0.12, side * mid], [-0.1, side * 0.03]], { colour: ink.dark, high: 0.045 });
    on.shape([[0.1, side * 0.03], [0.13, side * mid], [back + 0.05, side * out], [-0.05, side * mid],
      [-0.07, side * 0.03]], { colour: ink.white, high: 0.055 });
  }
}
