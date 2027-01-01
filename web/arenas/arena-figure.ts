import { ArenaGait, type Gait } from './arena-gait';

type Spot = readonly [number, number];
// How somebody stands or goes: facing, by the compass of the page; how many double steps they have gone; and how much
// of their full pace they are at, from 0, standing, to 1.
export interface Bearing { facing: number; gone: number; pace: number }
// A side of the body: its left or its right, where it lies from the middle of them, and whether it is the far one.
interface Side { left: boolean; out: Spot; far: boolean }

// Somebody standing on the floor of an arena, drawn as the floor's own things are: seen from above and a little from
// the south, lit from the north-west, their shadow falling away from them. A square of the floor is the measure.
export class ArenaFigure {
  // How tall and how wide they stand in the picture, in squares, from the middle of their feet.
  static readonly tall = 1.42;
  static readonly wide = 0.42;
  private static readonly ink = { cloth: '#8a6f4d', shade: '#5f4a33', dim: '#43341f', belt: '#33261a', hose: '#4a443c',
    far: '#28241f', shoe: '#1f1a16', skin: '#c99a73', hair: '#40291a', edge: 'rgba(12, 10, 9, .8)', shadow: 'rgba(8, 8, 12, .5)' } as const;
  // The length of a thigh, of a shin, and of either half of an arm; and how much of a step up or down the page is
  // seen, where it runs along the leg and only makes it look longer.
  private static readonly long = { thigh: 0.23, shin: 0.23, arm: 0.19 } as const;
  private static readonly along = 0.45;
  // Their shadow on the floor, drawn before whatever else lies there.
  static shadow(on: CanvasRenderingContext2D, [x, y]: Spot, unit: number): void {
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    this.shape(on, this.ink.shadow, () => { on.ellipse(0.3, 0.15, 0.5, 0.16, 0.5, 0, 7); });
    on.restore();
  }
  // The same with how they stand or go told first, to be handed on with that in it (Stood.draw).
  static as(bearing: Bearing, on: CanvasRenderingContext2D, put: Spot, unit: number): void {
    this.draw(on, put, unit, bearing);
  }
  // At a point of the canvas, so many of its points to a square.
  static draw(on: CanvasRenderingContext2D, [x, y]: Spot, unit: number, { facing, gone, pace }: Bearing): void {
    const gait = ArenaGait.of(pace), ahead: Spot = [Math.cos(facing), Math.sin(facing)], going = Math.min(1, pace * 4);
    const rise = ArenaGait.rise(gone, gait) * going, [side, front] = ahead;
    // The limbs of the side turned from the eye are drawn first, darker and a little higher, so that left and right are
    // told apart as they pass.
    const sides = [true, false].map(left => ({ left, out: left ? [front, -side] as const : [-front, side] as const }))
      .sort((a, b) => a.out[1] - b.out[1]).map((s, i): Side => ({ ...s, far: !i && Math.abs(side) > 0.35 }));
    const steps = sides.map(s => ArenaGait.foot(gone, gait, s.left)), limbs = [on, ahead, gait] as const;
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    for (const [i, s] of sides.entries()) {
      this.leg(limbs, s, { ahead: steps[i]!.ahead * going, up: steps[i]!.up * going }, rise);
    }
    // The body above the hips leans the way they go, the more the faster.
    const lean = 0.13 * gait.jog * going;
    on.transform(1, 0, -lean * side, 1 - lean * front * 0.15, -lean * side * 0.45, -rise);
    const over = this.over(side, front);
    for (const [i, s] of sides.entries()) { if (!over[i]) { this.arm(limbs, s, -steps[i]!.ahead * going); } }
    this.body(on, 0.68 + 0.32 * Math.abs(front));
    for (const [i, s] of sides.entries()) { if (over[i]) { this.arm(limbs, s, -steps[i]!.ahead * going); } }
    this.head(on, side, front);
    on.restore();
  }
  // Which arms are drawn over the body, the further one told first: going across at all, the nearer alone; straight
  // down the page both, and straight up neither, as the hands are before them.
  private static over(side: number, front: number): readonly [boolean, boolean] {
    return Math.abs(side) > 0.35 ? [false, true] : [front > 0, front > 0];
  }
  // A leg by its hip, its knee, which bends the way they face, and its ankle; and the shoe over it, its sole on the
  // foot's own place and its toe where they face.
  private static leg([on, [side, front]]: readonly [CanvasRenderingContext2D, Spot, Gait], { out, far }: Side,
    { ahead, up }: { ahead: number; up: number }, rise: number): void {
    // back: how much higher on the page the far side's leg stands, its hip as well as its foot.
    const { ink, long: { thigh, shin } } = this, back = out[1] * 0.05 - (far ? 0.02 : 0);
    const hip: Spot = [out[0] * 0.09 * (0.6 + 0.4 * Math.abs(front)), -0.5 - rise + back];
    const foot: Spot = [out[0] * 0.1 + ahead * side, back + ahead * front * this.along - up];
    const ankle: Spot = [foot[0] - side * 0.02, foot[1] - 0.075], [dx, dy] = [ankle[0] - hip[0], ankle[1] - hip[1]];
    const long = Math.hypot(dx, dy) || 1, bend = Math.sqrt(Math.max(0, ((thigh + shin) / 2) ** 2 - (long / 2) ** 2));
    // Square to the line from hip to ankle, toward where they face; from before or behind it is hardly seen.
    const knee: Spot = [hip[0] + dx / 2 + dy / long * bend * side,
      hip[1] + dy / 2 - Math.abs(dx) / long * bend * 0.3 * Math.abs(side)];
    this.limb(on, [hip, knee, ankle], [0.14, 'butt'], far ? ink.far : ink.hose);
    // A foot lifted behind points down, and one set down lies flat.
    const tip = up > 0.05 && ahead < 0.05 ? Math.min(1, (up - 0.05) * 7) * side : 0;
    this.shape(on, ink.shoe, () => {
      on.ellipse(foot[0] + side * 0.04, foot[1] - 0.052 + Math.max(0, front) * 0.012, 0.086 + 0.045 * Math.abs(side),
        0.055, tip, 0, 7);
    });
  }
  // An arm swung against the leg of its side: hanging at a walk, bent and close at a jog.
  private static arm([on, [side, front], { jog }]: readonly [CanvasRenderingContext2D, Spot, Gait], { out, far }: Side,
    swing: number): void {
    const { ink, long: { arm } } = this, up = swing * 2, fore = up + 0.15 + 1.1 * jog, seen = 0.35;
    const from: Spot = [out[0] * 0.19, -0.93];
    const elbow: Spot = [from[0] + Math.sin(up) * arm * side + out[0] * 0.04, from[1] + Math.cos(up) * arm];
    const hand: Spot = [elbow[0] + Math.sin(fore) * arm * side - out[0] * 0.05 * jog,
      elbow[1] + Math.cos(fore) * arm + Math.sin(fore) * arm * front * seen];
    this.limb(on, [from, elbow, hand], [0.115, 'round'], far || out[1] < 0 ? ink.dim : ink.shade);
    this.shape(on, ink.skin, () => { on.arc(...hand, 0.05, 0, 7); });
  }
  // broad: how much of their breadth is seen, all of it from before or behind.
  private static body(on: CanvasRenderingContext2D, broad: number): void {
    const { ink } = this;
    on.save();
    on.scale(broad, 1);
    this.shape(on, ink.cloth, () => {
      on.moveTo(-0.17, -1.0); on.quadraticCurveTo(0, -1.07, 0.17, -1.0); on.lineTo(0.25, -0.38);
      on.quadraticCurveTo(0, -0.29, -0.25, -0.38); on.closePath();
    }, true);
    this.shape(on, ink.shade, () => {
      on.moveTo(0.06, -1.03); on.lineTo(0.17, -1.0); on.lineTo(0.25, -0.38); on.lineTo(0.1, -0.34); on.closePath();
    });
    this.shape(on, ink.belt, () => { on.rect(-0.215, -0.66, 0.43, 0.055); });
    on.restore();
  }
  private static head(on: CanvasRenderingContext2D, side: number, front: number): void {
    const { ink } = this;
    this.shape(on, ink.hair, () => { on.arc(0, -1.2, 0.165, 0, 7); }, true);
    // The face, where it is turned to be seen: under the hair, and round to the side they go.
    if (front > -0.5) {
      const wide = 0.115 - 0.03 * Math.abs(side);
      this.shape(on, ink.skin, () => { on.ellipse(side * 0.07, -1.16 + 0.02 * front, wide, 0.105, 0, 0, 7); });
    }
  }
  private static shape(on: CanvasRenderingContext2D, fill: string, path: () => void, edged = false): void {
    on.beginPath();
    path();
    on.fillStyle = fill;
    on.fill();
    if (edged) { Object.assign(on, { strokeStyle: this.ink.edge, lineWidth: 0.025, lineJoin: 'round' }); on.stroke(); }
  }
  // A limb by its three joints.
  private static limb(on: CanvasRenderingContext2D, [from, bend, to]: readonly [Spot, Spot, Spot],
    [thick, cap]: readonly [number, CanvasLineCap], ink: string): void {
    on.beginPath();
    on.moveTo(...from);
    on.lineTo(...bend);
    on.lineTo(...to);
    Object.assign(on, { strokeStyle: ink, lineWidth: thick, lineCap: cap, lineJoin: 'round' });
    on.stroke();
  }
}
