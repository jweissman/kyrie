import { Ink, Looks, type Look } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
import type { V } from '../figure/space';

// What goes about a town and is nobody: a cart behind a horse, and a boat under whoever rows it. They are seen as a
// beast is, whose length lies along the floor, and each hangs on two bones: its body, and its wheels.
export class Wains {
  static readonly names = ['cart', 'boat', 'bench', 'barrow', 'wheel', 'jar'] as const;
  static readonly looks: Readonly<Record<(typeof Wains.names)[number], Look>> = {
    cart: { parts: ['cart'], beast: true, inks: { ...Looks.plain, wood: [118, 86, 56], hose: [88, 62, 42],
      shield: [158, 142, 112], mail: [136, 116, 62] } },
    boat: { parts: ['boat'], beast: true, inks: { ...Looks.plain, wood: [104, 76, 52], hose: [132, 102, 70] } },
    barrow: { parts: ['barrow'], beast: true, inks: { ...Looks.plain, wood: [122, 90, 58], hose: [88, 62, 42],
      helm: [168, 98, 62] } },
    jar: { parts: ['barrow.0'], beast: true, inks: { ...Looks.plain, helm: [172, 104, 66] } },
    wheel: { parts: ['wheel'], beast: true, inks: { ...Looks.plain, wood: [134, 102, 68], hose: [92, 68, 46] } },
    bench: { parts: ['bench'], beast: true, inks: { ...Looks.plain, wood: [112, 84, 56], hose: [84, 62, 42] } } };
  // The same with nothing in it, with one thing, and so on, where any are seen in it.
  static some(name: (typeof Wains.names)[number]): Look[] {
    const look = this.looks[name];
    return name !== 'barrow' ? [look] : Array.from({ length: this.jars.length + 1 }, (_, many) => ({ ...look,
      parts: [...look.parts, ...this.jars.slice(0, many).map((_j, i) => `barrow.${i + 1}`)] }));
  }
  // How far its wheels are from its middle, and how high that is.
  private static readonly wheel = { at: -6, high: 25 } as const;
  constructor(private readonly by: Mesh) {
    by.part('cart', () => { this.cart(); }, true);
    by.part('boat', () => { this.boat(); }, true);
    by.part('barrow', () => { this.barrow(); }, true);
    for (let n = 0; n < Wains.jars.length; n++) { by.part(`barrow.${n + 1}`, () => { this.jar(Wains.jars[n]!); }); }
    by.part('barrow.0', () => { this.jar([0, 0], -38); });
    by.part('wheel', () => { this.great(); }, true);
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
    // And the great wheel, which goes the other way about: whoever is in it walks on, and its floor comes to them.
    const by = gone * 100 / this.tread, [k, q] = [Math.cos(by), Math.sin(by)], { tread } = this;
    out.set([k, 0, -q, q * tread, 0, 1, 0, 0, q, 0, k, tread - k * tread], 24);
    return out;
  }
  // How far the great wheel's boards are from its middle.
  static readonly tread = 112;
  // How far its rim goes from one of its boards to the next.
  static readonly boards = 2 * Math.PI * Wains.tread / 100 / 20;
  // Where jars stand in a barrow, the first first.
  private static readonly jars = [[14, -12], [14, 12], [-10, -12], [-10, 12], [-34, -12], [-34, 12]] as const;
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
  // A bed on two wheels, low, and two handles behind for whoever pushes it.
  private barrow(): void {
    const { wood, hose } = Ink;
    this.box([-6, 0, 34], [78, 50, 4], wood);
    for (const y of [-25, 25]) { this.board([[-45, y, 38], [33, y, 38], [33, y, 50], [-45, y, 50]], [-6, 0, 42], hose); }
    this.board([[33, -25, 38], [33, 25, 38], [33, 25, 50], [33, -25, 50]], [-6, 0, 42], hose);
    for (const y of [-14, 14]) { this.box([-69, y, 46], [56, 3.6, 3.6], wood); }
    for (const side of [-1, 1]) { this.wheel(side); }
  }
  private jar([x, y]: readonly [number, number], up = 0): void {
    const { by } = this, { helm } = Ink;
    by.apart();
    const all = ([[38, 3], [46, 8.4], [60, 12.6], [71, 11.6], [77, 5.6], [84, 4], [87, 5.6]] as const).map(([z, w]) =>
      by.hoop({ on: [x, y, z + up], r: [1, 0, 0], f: [0, 1, 0], w, d: w, bones: [0], ink: helm }, 7));
    for (let i = 1; i < all.length; i++) { by.tube(all[i - 1]!, all[i]!); }
    by.shut(all.at(-1)!);
  }
  // Two rims and the boards between them, which whoever walks in it stands on.
  private great(): void {
    const { by } = this, { tread } = Wains, { wood, hose } = Ink, r: V = [1, 0, 0], f: V = [0, 0, 1], many = 20, half = 52;
    const rim = (y: number, w: number): number[] => by.hoop({ on: [0, y, tread], r, f, w, d: w, bones: [2], ink: wood }, many);
    for (const y of [-half, half]) {
      by.apart();
      const [a, b, c, d] = [rim(y - 2.5, tread + 9), rim(y + 2.5, tread + 9), rim(y + 2.5, tread - 2), rim(y - 2.5, tread - 2)] as
        [number[], number[], number[], number[]];
      for (const [one, other] of [[a, b], [b, c], [c, d], [d, a]] as const) { by.tube(one, other); }
    }
    for (let n = 0; n < many; n++) {
      const [s, t] = [n / many, (n + 0.62) / many].map(k => k * 2 * Math.PI) as [number, number], far = tread + 1;
      const at = (k: number, y: number): V => [Math.cos(k) * far, y, tread + Math.sin(k) * far];
      this.board([at(s, -half), at(t, -half), at(t, half), at(s, half)], [0, 0, tread], hose, 2);
    }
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
