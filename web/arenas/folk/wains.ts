import { Ink, Looks, type Look } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
import type { V } from '../figure/space';

// What goes about a town and is nobody: a cart behind a horse, and a boat under whoever rows it. They are seen as a
// beast is, whose length lies along the floor, and each hangs on two bones: its body, and its wheels.
export class Wains {
  static readonly names = ['cart', 'boat', 'bench'] as const;
  static readonly looks: Readonly<Record<(typeof Wains.names)[number], Look>> = {
    cart: { parts: ['cart'], beast: true, inks: { ...Looks.plain, wood: [118, 86, 56], hose: [88, 62, 42],
      shield: [158, 142, 112], mail: [136, 116, 62] } },
    boat: { parts: ['boat'], beast: true, inks: { ...Looks.plain, wood: [104, 76, 52], hose: [132, 102, 70] } },
    bench: { parts: ['bench'], beast: true, inks: { ...Looks.plain, wood: [112, 84, 56], hose: [84, 62, 42] } } };
  // How far its wheels are from its middle, and how high that is.
  private static readonly wheel = { at: -6, high: 25 } as const;
  constructor(private readonly by: Mesh) {
    by.part('cart', () => { this.cart(); }, true);
    by.part('boat', () => { this.boat(); }, true);
    by.part('bench', () => { this.bench(); }, true);
  }
  // As high as a step is (Works.sits), and as long as two sit on.
  private bench(): void {
    for (const y of [-32, 32]) { this.box([0, y, 0], [20, 6, 19], Ink.hose); }
    this.box([0, 0, 19], [26, 92, 4], Ink.wood);
  }
  // The bones of either after it has gone so far, in squares: nothing of it moves but the wheels.
  static bones(gone: number): Float32Array {
    const out = new Float32Array(27 * 12), { at, high } = this.wheel, turn = gone * 100 / high;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let n = 0; n < 27; n++) { out.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], n * 12); }
    out.set([c, 0, s, at - at * c - high * s, 0, 1, 0, 0, -s, 0, c, high + at * s - high * c], 12);
    return out;
  }
  // How far it goes before its wheels are as they were: they have eight spokes.
  static readonly round = 2 * Math.PI * Wains.wheel.high / 100 / 8;
  private board(corners: readonly [V, V, V, V], on: V, ink: number, bone = 0): void {
    const [a, b, c, d] = corners.map(at => this.by.corner({ at, on, bones: [bone], ink })) as
      [number, number, number, number];
    this.by.apart();
    this.by.face(a, b, c);
    this.by.face(a, c, d);
  }
  private box([x, y, z]: V, [long, wide, high]: V, ink: number): void {
    const [l, w] = [long / 2, wide / 2], on: V = [x, y, z + high / 2];
    const ring = (up: number): number[] => ([[l, w], [-l, w], [-l, -w], [l, -w]] as const).map(([dx, dy]) =>
      this.by.corner({ at: [x + dx, y + dy, z + up], on, bones: [0], ink }));
    this.by.apart();
    const [low, top] = [ring(0), ring(high)];
    this.by.tube(low, top);
    this.by.shut(top);
  }
  // A bed with sides, two shafts to the horse before it, two wheels, and sacks and a barrel in it.
  private cart(): void {
    const { by } = this, { wood, hose, shield, mail } = Ink, mid: V = [0, 0, 60];
    this.box([-6, 0, 34], [84, 50, 4], wood);
    for (const y of [-25, 25]) {
      this.board([[-48, y, 38], [36, y, 38], [36, y * 1.14, 56], [-48, y * 1.14, 56]], [-6, 0, 44], hose);
    }
    for (const x of [-48, 36]) {
      this.board([[x, -25, 38], [x, 25, 38], [x, 28, 52], [x, -28, 52]], [-6, 0, 44], hose);
    }
    for (const y of [-17, 17]) { this.box([84, y, 36], [104, 3.4, 3.4], wood); }
    for (const [x, y, r] of [[-30, -8, 13], [-32, 12, 12], [-10, 2, 14], [14, -9, 12]] as const) {
      by.apart();
      const rings = ([[0, 1], [9, 1.06], [17, 0.7]] as const).map(([up, k]) => by.hoop({ on: [x, y, 38 + up],
        r: [1, 0, 0], f: [0, 1, 0], w: r * k, d: r * k * 0.86, bones: [0], ink: x > 0 ? mail : shield }, 7));
      by.tube(rings[0]!, rings[1]!);
      by.tube(rings[1]!, rings[2]!);
      by.shut(rings[2]!.toReversed(), by.corner({ at: [x, y, 59], on: mid, bones: [0], ink: x > 0 ? mail : shield }));
    }
    for (const side of [-1, 1]) { this.wheel(side); }
  }
  private wheel(side: number): void {
    const { by } = this, { at, high } = Wains.wheel, { wood, hose } = Ink, r: V = [1, 0, 0], f: V = [0, 0, 1];
    const rim = (y: number, w: number): number[] => by.hoop({ on: [at, y * side, high], r, f, w, d: w, bones: [1],
      ink: hose }, 12);
    by.apart();
    const [inner, outer, lip] = [rim(30, high), rim(34, high), rim(34, high - 4)], back = rim(30, high - 4);
    for (const [a, b] of [[inner, outer], [outer, lip], [back, inner]] as const) { by.tube(a!, b!); }
    for (let n = 0; n < 4; n++) {
      const t = n / 4 * Math.PI, [c, s] = [Math.cos(t), Math.sin(t)], long = high - 3;
      this.board([[-c * long - s * 1.4, -s * long + c * 1.4], [c * long - s * 1.4, s * long + c * 1.4],
        [c * long + s * 1.4, s * long - c * 1.4], [-c * long + s * 1.4, -s * long - c * 1.4]].map(([x, z]): V =>
        [at + x!, 32.5 * side, high + z!]) as [V, V, V, V], [at, 0, high], wood, 1);
    }
    by.apart();
    by.shut(by.hoop({ on: [at, 36 * side, high], r, f, w: 5, d: 5, bones: [1], ink: hose }, 6));
  }
  // So far before its middle, half as wide, and how high its edge and its keel are there.
  private static readonly ribs = [[-118, 15, 30, 20], [-76, 32, 23, 4], [-16, 39, 20, 0], [52, 35, 21, 0],
    [100, 18, 27, 6], [130, 1.5, 36, 26]] as const;
  private boat(): void {
    const { by } = this, { wood, hose } = Ink;
    const rows = Wains.ribs.map(([x, wide, high, low]) => [[-1, 1], [-0.74, 0.36], [0, 0], [0.74, 0.36], [1, 1]]
      .map(([y, z]) => by.corner({ at: [x, y! * wide, low + (high - low) * z!], on: [x * 0.9, 0, high + 16], bones: [0],
        ink: wood, dark: 0.72 + 0.28 * z! })));
    for (let i = 1; i < rows.length; i++) { by.sheet(rows[i - 1]!, rows[i]!); }
    by.apart();
    by.shut(rows[0]!);
    for (const [x, wide] of [[-62, 27], [-4, 31], [64, 25]] as const) { this.box([x, 0, 11], [15, wide * 2, 3], hose); }
  }
}
