import { ArenaGait, type Gait } from './arena-gait';
import type { Carriage } from './figure/carriage';
import { LightHeld } from './figure/light-held';

type Spot = readonly [number, number];
const inks = { cloth: '#8a6f4d', shade: '#5f4a33', dim: '#43341f', belt: '#33261a', hose: '#4a443c',
  far: '#28241f', shoe: '#1f1a16', skin: '#c99a73', hair: '#40291a', edge: 'rgba(12, 10, 9, .8)',
    shadow: 'rgba(8, 8, 12, .5)' } as const;
// How somebody stands or goes: facing, by the compass of the page; how many double steps they have gone; and how much
// of their full pace they are at, from 0, standing, to 1. swing: how far they are through a blow. lies: how far they
// have gone down. casts: their left arm held out at what a spell of theirs goes to, by the compass, and how far it is
// up. light: whether they hold one up in their left. look: their clothes, by the colour of each, and what they
// hold, which may be changed at any time. borne: how their weight comes after them, where they are drawn so.
export interface Bearing { facing: number; gone: number; pace: number; swing?: number; lies?: number; look?: Look;
  casts?: Casting; light?: boolean; borne?: Carriage }
export type Look = Partial<Record<keyof typeof inks, string>> & { holds?: 'cudgel' | 'staff' | 'sword' };
interface Casting { aim: number; up: number }
// A hand held up, and whether it is before the body.
interface Raised { hand: Spot; before: boolean }
type Inks = Record<keyof typeof inks, string>;
// The canvas, which way they face, how they go, and their colours.
type Limbs = readonly [CanvasRenderingContext2D, Spot, Gait, Inks];
// A side of the body: its left or its right, where it lies from the middle of them, and whether it is the far one.
interface Side { left: boolean; out: Spot; far: boolean }

// Somebody standing on the floor of an arena, drawn as the floor's own things are: seen from above and a little from
// the south, lit from the north-west, their shadow falling away from them. A square of the floor is the measure.
export class ArenaFigure {
  // How tall and how wide they stand in the picture, in squares, from the middle of their feet.
  static readonly tall = 1.42;
  static readonly wide = 0.42;
  // The length of a thigh, of a shin, and of either half of an arm; and how much of a step up or down the page is
  // seen, where it runs along the leg and only makes it look longer.
  private static readonly long = { thigh: 0.23, shin: 0.23, arm: 0.19 } as const;
  private static readonly along = 0.45;
  // Their shadow on the floor, drawn before whatever else lies there.
  static shadow(on: CanvasRenderingContext2D, [x, y]: Spot, unit: number): void {
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    this.shape(on, inks.shadow, () => { on.ellipse(0.3, 0.15, 0.5, 0.16, 0.5, 0, 7); });
    on.restore();
  }
  // The same with how they stand or go told first, to be handed on with that in it (Stood.draw).
  static as(bearing: Bearing, on: CanvasRenderingContext2D, put: Spot, unit: number): void {
    this.draw(on, put, unit, bearing);
  }
  // At a point of the canvas, so many of its points to a square.
  static draw(on: CanvasRenderingContext2D, [x, y]: Spot, unit: number, bearing: Bearing): void {
    const { facing, gone, pace, swing = 0, lies = 0, casts, light, look: { holds, ...own } = {} } = bearing;
    const ink: Inks = { ...inks, ...own };
    const gait = ArenaGait.of(pace), ahead: Spot = [Math.cos(facing), Math.sin(facing)], going = Math.min(1, pace * 4);
    const rise = ArenaGait.rise(gone, gait) * going, [side, front] = ahead;
    // The limbs of the side turned from the eye are drawn first, darker and a little higher, so that left and right are
    // told apart as they pass.
    const sides = [true, false].map(left => ({ left, out: left ? [front, -side] as const : [-front, side] as const }))
      .sort((a, b) => a.out[1] - b.out[1]).map((s, i): Side => ({ ...s, far: !i && Math.abs(side) > 0.35 }));
    const steps = sides.map(s => ArenaGait.foot(gone, gait, s.left)), limbs = [on, ahead, gait, ink] as const;
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    // Down on their side, about their feet.
    if (lies) { on.rotate(lies * Math.PI / 2 * (side < 0 ? -1 : 1)); }
    for (const [i, s] of sides.entries()) {
      this.leg(limbs, s, { ahead: steps[i]!.ahead * going, up: steps[i]!.up * going }, rise);
    }
    // The body above the hips leans the way they go, the more the faster.
    const lean = 0.13 * gait.jog * going;
    on.transform(1, 0, -lean * side, 1 - lean * front * 0.15, -lean * side * 0.45, -rise);
    const held = light && !lies ? this.raised(bearing, [lean * side, 1 - lean * front * 0.15], rise) : undefined;
    const over = this.over(side, front);
    // An arm held out is before the body, or behind it where it is held out up the page.
    const last = held ? sides.map((s, i) => s.left ? held.before : over[i]!)
      : casts ? sides.map((s, i) => s.left ? Math.sin(casts.aim) > -0.3 : over[i]!) : over;
    for (const before of [false, true]) {
      if (before) { this.body(on, ink, 0.68 + 0.32 * Math.abs(front)); }
      for (const [i, s] of sides.entries()) {
        if (last[i] !== before) { continue; }
        this.arm(limbs, s, { back: -steps[i]!.ahead * going, ...!s.left ? { swing, holds } : { casts, held } });
      }
    }
    this.head(on, ink, [side, front]);
    on.restore();
  }
  // Which arms are drawn over the body, the further one told first: going across at all, the nearer alone; straight
  // down the page both, and straight up neither, as the hands are before them.
  private static over(side: number, front: number): readonly [boolean, boolean] {
    return Math.abs(side) > 0.35 ? [false, true] : [front > 0, front > 0];
  }
  // A leg by its hip, its knee, which bends the way they face, and its ankle; and the shoe over it, its sole on the
  // foot's own place and its toe where they face.
  private static leg([on, [side, front], , ink]: Limbs, { out, far }: Side,
    { ahead, up }: { ahead: number; up: number }, rise: number): void {
    // back: how much higher on the page the far side's leg stands, its hip as well as its foot.
    const { thigh, shin } = this.long, back = out[1] * 0.05 - (far ? 0.02 : 0);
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
  private static arm([on, [side, front], { jog }, ink]: Limbs, { out, far }: Side,
    { back, swing = 0, holds, casts, held }: { back: number; swing?: number; holds?: Look['holds']; casts?: Casting;
      held?: Raised }): void {
    const { arm } = this.long, up = back * 2, fore = up + 0.15 + 1.1 * jog, seen = 0.35;
    const from: Spot = [out[0] * 0.19, -0.93];
    if (swing) { this.blow([on, [side, front], ink], from, swing, holds); return; }
    let elbow: Spot = [from[0] + Math.sin(up) * arm * side + out[0] * 0.04, from[1] + Math.cos(up) * arm];
    let hand: Spot = [elbow[0] + Math.sin(fore) * arm * side - out[0] * 0.05 * jog,
      elbow[1] + Math.cos(fore) * arm + Math.sin(fore) * arm * front * seen];
    if (casts) {
      const to = this.out(from, casts.aim), mid: Spot = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.03];
      [elbow, hand] = [this.part(elbow, mid, casts.up), this.part(hand, to, casts.up)];
    }
    if (held) {
      ({ hand } = held);
      elbow = [(from[0] + hand[0]) / 2 + out[0] * 0.05, Math.max(from[1], hand[1]) + 0.07];
    }
    if (holds === 'staff') {
      hand = this.staff(on, [side, front], jog, back);
      elbow = [(from[0] + hand[0]) / 2 - 0.05 * side, (from[1] + hand[1]) / 2 + 0.03];
    }
    // What is held hangs from the hand, a little before them.
    if (holds && holds !== 'staff') { this.held(on, hand, [side * 0.16, 0.27 + front * 0.06]); }
    this.limb(on, [from, elbow, hand], [0.115, 'round'], far || out[1] < 0 ? ink.dim : ink.shade);
    this.shape(on, ink.skin, () => { on.arc(...hand, 0.05, 0, 7); });
  }
  // A staff, as the figure in the round has it (Stances.staff): at the trail as they run, all but level by the hip; and
  // upright else, its foot set down with the left foot, by: so far before them. Gives the hand that holds it.
  private static staff(on: CanvasRenderingContext2D, [side, front]: Spot, jog: number, by: number): Spot {
    // Each told before them and up, as they stand or walk and as they run.
    const [foot, hand, head] = ([[[0.15 + by, 0], [-0.5 + by * 0.3, 0.42]],
      [[0.13 + by * 0.4, 0.62], [0.03 + by * 0.3, 0.52]],
      [[0.12 - by * 0.2, 1.25], [0.6 + by * 0.3, 0.63]]] as const).map(([still, runs]): Spot => {
      const [before, up] = this.part(still, runs, jog);
      return [before * side - 0.24 * front, before * front * 0.6 + 0.24 * side * 0.4 - up];
    }) as [Spot, Spot, Spot];
    this.limb(on, [foot, hand, head], [0.05, 'round'], '#5d4229');
    this.limb(on, [this.part(head, hand, 0.1), head, head], [0.085, 'round'], '#4b3420');
    return hand;
  }
  // The hand that holds a light up, where that is seen (LightHeld), told for a body that leans so and has risen so far.
  private static raised(bearing: Bearing, [lean, tall]: Spot, rise: number): Raised {
    const { off: [across, down], up } = LightHeld.by(bearing), y = (down - up + rise) / tall;
    return { hand: [across + lean * (y + 0.45), y], before: down > 0 };
  }
  private static part([x, y]: Spot, [tx, ty]: Spot, part: number): Spot {
    return [x + (tx - x) * part, y + (ty - y) * part];
  }
  // Where the hand of an arm is that is held out from a shoulder; and that of whoever faces so, with their left arm
  // out, in squares from their feet, as it is seen.
  private static out([x, y]: Spot, aim: number): Spot {
    return [x + Math.cos(aim) * this.long.arm * 1.9, y + Math.sin(aim) * this.long.arm * 1.3 - 0.05];
  }
  static hand(facing: number, aim: number): Spot { return this.out([Math.sin(facing) * 0.19, -0.93], aim); }
  // The arm that strikes, going round before them from their right to their left, held out and low.
  private static blow([on, [side, front], ink]: readonly [CanvasRenderingContext2D, Spot, Inks], from: Spot,
    swing: number, holds?: Look['holds']): void {
    const turn = Math.atan2(front, side) + 1.5 - 3 * Math.min(1, swing * 1.6), { arm } = this.long;
    const to: Spot = [Math.cos(turn), Math.sin(turn) * 0.6];
    const elbow: Spot = [from[0] + to[0] * arm, from[1] + to[1] * arm + 0.08];
    const hand: Spot = [elbow[0] + to[0] * arm, elbow[1] + to[1] * arm + 0.04];
    if (holds) { this.held(on, hand, [to[0] * 0.5, to[1] * 0.5 + 0.03]); }
    this.limb(on, [from, elbow, hand], [0.115, 'round'], ink.shade);
    this.shape(on, ink.skin, () => { on.arc(...hand, 0.05, 0, 7); });
  }
  private static held(on: CanvasRenderingContext2D, hand: Spot, [dx, dy]: Spot): void {
    const to: Spot = [hand[0] + dx, hand[1] + dy], near: Spot = [hand[0] + dx * 0.55, hand[1] + dy * 0.55];
    this.limb(on, [hand, near, to], [0.055, 'round'], '#4b3420');
    this.limb(on, [near, to, to], [0.085, 'round'], '#5d4229');
  }
  // broad: how much of their breadth is seen, all of it from before or behind.
  private static body(on: CanvasRenderingContext2D, ink: Inks, broad: number): void {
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
  private static head(on: CanvasRenderingContext2D, ink: Inks, [side, front]: Spot): void {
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
    if (edged) { Object.assign(on, { strokeStyle: inks.edge, lineWidth: 0.025, lineJoin: 'round' }); on.stroke(); }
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
