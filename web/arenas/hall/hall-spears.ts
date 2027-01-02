import type { Point } from 'kyr-cartographer';
import { FireParts } from '../../effects/spells/fire-parts';
import type { Stood, Thing } from '../arena-painter';
import { Space } from '../figure/space';
import { SpearHeld } from '../figure/spear-held';
import { HallCaptain, type Captain } from './hall-captain';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';

// Where somebody is put on a canvas of so many points to one of the page's, and how many there are to a square.
interface Put { put: (at: Point, points: number) => [number, number]; points: number; unit: number; still: boolean }
// The ways that a floor is cracked by: each from place to place, and how wide it is where it begins.
interface Crack { line: Point[]; wide: number }

// What a captain leaves beside itself (OR-14394): its spear in the air, and in the floor; the shadow that closes where
// it will come down, and the stones that it cracks there.
export class HallSpears {
  // How high the point is as it is let go, in squares; how steep the spear is as it goes and as it stands; and where
  // the hand would be that held it, to the right and up, in hundredths (SpearHeld).
  private static readonly is = { high: 1.05, steep: [0.02, -0.8], held: [7, 70] } as const;
  private static readonly shadow = { size: 128, darks: 5 } as const;
  // How long the cracks are seen, in milliseconds, and for how long they are going.
  private static readonly lies = { all: 7000, goes: 2500 } as const;
  // Drawn as the first of them springs, and kept.
  private made?: Readonly<Record<'closing' | 'cracked', HTMLCanvasElement>>;
  private get pictures(): Readonly<Record<'closing' | 'cracked', HTMLCanvasElement>> {
    return this.made ??= { closing: HallSpears.closes(), cracked: HallSpears.cracks() };
  }
  private readonly fallen: { at: Point; wide: number; since: number }[] = [];
  clear(): void { this.fallen.length = 0; }
  // The spears, those who threw them being dead or not.
  stood(rats: ReadonlyMap<number, Rat>, by: Put): Stood[] {
    return [...rats].flatMap(([n, { captain }]) => captain?.spear ? [HallSpears.one(n, captain.spear, by)] : []);
  }
  private static one(n: number, { from, to, since, lasts }: NonNullable<Captain['spear']>,
    { put, points, unit, still }: Put): Stood {
    const { high, steep: [first, last], held } = this.is, s = Math.min(1, since / lasts), { long } = SpearHeld;
    const way = Math.atan2(to[1] - from[1], to[0] - from[0]), [c, t] = [Math.cos(way), Math.sin(way)];
    const on = Math.max(0, since - lasts), shakes = still || !on ? 0 : 0.07 * Math.exp(-5 * on) * Math.sin(38 * on);
    const steep = first + (last - first) * s ** 2 + shakes, flat = Math.cos(steep) * long;
    // Its point goes from before whoever throws it to the floor, and the rest of it comes after that.
    const tip = [0, 1].map(i => from[i]! + (i ? t : c) * 1.2 * (1 - s) + (to[i]! - from[i]!) * s) as [number, number];
    const up = high * (1 - s) + 0.5 * s * (1 - s), [dx, dy] = HallCaptain.seen([held[0], flat,
      held[1] + Math.sin(steep) * long], way), [px, py] = put(tip, points);
    const at: Point = [tip[0] - c * flat / 200, s < 1 ? tip[1] : Math.max(tip[1], tip[1] - t * flat / 100)];
    return { id: `spear-${n}`, at, put: [px - dx * unit, py - (up * Space.rise + dy) * unit], unit,
      tall: 1.5, wide: 1.5, short: s < 1 ? 0 : 1, seen: 0.5,
      body: { of: 'spear', facing: way, gone: 0, pace: 0,
        wields: { does: 'spears', art: 'lies', steep, lasts: Infinity, since: 1 } },
      draw: HallSpears.plain.bind(undefined, [HallCaptain.seen([held[0], -flat / 2,
        held[1] - Math.sin(steep) * long / 2], way), [dx, dy]]) };
  }
  // For a painter by hand, in whose sheets nobody has one: what each captain has in its hand.
  held(rats: ReadonlyMap<number, Rat>, { put, points, unit, still }: Put): Stood[] {
    return [...rats].flatMap(([n, rat]) => {
      const line = HallCaptain.spear(rat), at = HallFalls.at(rat, still);
      return !line ? [] : [{ id: `held-${n}`, at: [at[0], at[1] + 0.02], put: put(at, points), unit, tall: 1.5, wide: 1.5,
        short: 0, seen: 1, draw: HallSpears.plain.bind(undefined, line) } satisfies Stood];
    });
  }
  // A shaft and its head, from a place to another, and a shield at a third, in squares from where it is put.
  static plain(this: void, [[a, b], [c, d], shield]: readonly [Point, Point, Point?], on: CanvasRenderingContext2D,
    [x, y]: readonly [number, number], unit: number): void {
    for (const [ink, wide, from, to] of [['#1c140d', 0.09, 0, 1], ['#7a5835', 0.05, 0, 0.86], ['#a83a26', 0.1, 0.8, 0.83],
      ['#c9ced4', 0.09, 0.87, 1]] as const) {
      on.beginPath();
      on.moveTo(x + (a + (c - a) * from) * unit, y + (b + (d - b) * from) * unit);
      on.lineTo(x + (a + (c - a) * to) * unit, y + (b + (d - b) * to) * unit);
      Object.assign(on, { strokeStyle: ink, lineWidth: wide * unit, lineCap: 'round' });
      on.stroke();
    }
    if (!shield) { return; }
    for (const [ink, round] of [['#1c140d', 0.31], ['#a67a44', 0.28], ['#a83a26', 0.23], ['#a67a44', 0.07]] as const) {
      on.beginPath();
      on.ellipse(x + shield[0] * unit, y + shield[1] * unit, round * 0.8 * unit, round * unit, 0, 0, 7);
      on.fillStyle = ink;
      on.fill();
    }
  }
  on(ms: number): void {
    for (const one of this.fallen) { one.since += ms; }
    while (this.fallen[0] && this.fallen[0].since > HallSpears.lies.all) { this.fallen.shift(); }
  }
  comes(at: Point, wide: number): void { this.fallen.push({ at, wide, since: 0 }); }
  // What is on the floor, and has nothing that stands.
  things(rats: ReadonlyMap<number, Rat>): Thing[] {
    const { shadow: { size, darks }, lies } = HallSpears, out: Thing[] = [];
    for (const { captain = {} } of rats.values()) {
      const s = HallCaptain.springs(captain);
      if (s === undefined || !captain.leaps) { continue; }
      const wide = captain.leaps.wide * (1.5 - 1.05 * s ** 1.4), dark = Math.min(darks - 1, Math.floor(s * darks));
      out.push(HallSpears.flat('hall/closing', this.pictures.closing, [dark * size, size], { at: captain.leaps.to, wide }));
    }
    for (const { at, wide, since } of this.fallen) {
      const left = 1 - Math.max(0, since - lies.all + lies.goes) / lies.goes;
      out.push(HallSpears.flat('hall/cracked', this.pictures.cracked, [Math.floor((1 - left) * darks * 0.999) * size * 2,
        size * 2], { at, wide }));
    }
    return out;
  }
  private static flat(key: string, picture: HTMLCanvasElement, [from, size]: readonly [number, number],
    { at, wide }: { at: Point; wide: number }): Thing {
    return { key, picture, cut: [0, 0, 0, 0], shade: [from, 0, size, size], foot: [size / 2, size / 2],
      unit: size / 2 / wide, at, up: 0, wide };
  }
  private static canvas(size: number, draw: (on: CanvasRenderingContext2D, n: number) => void): HTMLCanvasElement {
    const { darks } = this.shadow, canvas = document.createElement('canvas'), on = canvas.getContext('2d')!;
    Object.assign(canvas, { width: size * darks, height: size });
    for (let n = 0; n < darks; n++) {
      on.save();
      on.translate((n + 0.5) * size, size / 2);
      draw(on, n);
      on.restore();
    }
    return canvas;
  }
  // Soft, and darker and harder the nearer it is; and with a rim of light about it, or it would not be seen on a floor
  // that is as dark.
  private static closes(): HTMLCanvasElement {
    const { size, darks } = this.shadow;
    return this.canvas(size, (on, n) => {
      const near = n / (darks - 1), dark = 0.35 + 0.6 * near, rim = 0.1 + 0.2 * near;
      const edge = on.createRadialGradient(0, 0, 0, 0, 0, size / 2);
      for (const [at, ink] of [[0, `rgba(6, 5, 10, ${dark})`], [0.56 + 0.2 * near, `rgba(6, 5, 10, ${dark * 0.95})`],
        [0.8, `rgba(40, 24, 22, ${dark * 0.6})`], [0.87, `rgba(226, 158, 112, ${rim})`],
        [1, 'rgba(226, 158, 112, 0)']] as const) {
        edge.addColorStop(at, ink);
      }
      on.fillStyle = edge;
      on.fillRect(-size / 2, -size / 2, size, size);
    });
  }
  // A floor broken from one place outward: ways that go crooked and fork, and others across them, so that there are
  // plates of stone between; each with a pale edge, where it is new.
  private static ways(): Crack[] {
    const lines: Crack[] = [], { ways } = this.broken;
    for (let i = 0; i < ways; i++) {
      const long = 4 + Math.round(3 * this.drawn(i, 50));
      lines.push({ line: Array.from({ length: long + 1 }, (_, k) => this.goes(i, k)), wide: 3.2 });
      // Across to the next, here and there, the nearer the middle the oftener.
      for (const k of [2, 3, 4, 5]) {
        if (this.drawn(i, 60 + k) >= 1.05 - k * 0.17) { continue; }
        lines.push({ line: [this.goes(i, k), this.goes(i + 1, k)], wide: 2 - k * 0.25 });
      }
      const [x, y] = this.goes(i, 4), [u, v] = this.goes(i + 0.45, 6);
      if (long > 4) { lines.push({ line: [[x, y], [(x + u) / 2 * 1.04, (y + v) / 2], [u, v]], wide: 1.5 }); }
    }
    return lines;
  }
  private static readonly broken = { ways: 11, steps: 7 } as const;
  private static drawn(i: number, k: number): number { return FireParts.drawn(i * 31 + 7, k); }
  // Where the way of such a number is after so many steps out.
  private static goes(i: number, k: number): Point {
    const { ways, steps } = this.broken, n = i % ways;
    const turn = (i + 0.62 * (this.drawn(n, k) - 0.5) + 0.25 * Math.sin(k + n)) / ways * 2 * Math.PI;
    const far = this.shadow.size * 0.94 * (k / steps) ** 1.25 * (0.72 + 0.28 * this.drawn(n, 40));
    return [Math.cos(turn) * far, Math.sin(turn) * far];
  }
  private static cracks(): HTMLCanvasElement {
    const size = this.shadow.size * 2, { darks } = this.shadow, half = size / 2, lines = this.ways();
    return this.canvas(size, (on, n) => {
      on.globalAlpha = 1 - n / darks;
      on.lineCap = 'round';
      const pit = on.createRadialGradient(0, 0, 0, 0, 0, half * 0.5);
      pit.addColorStop(0, 'rgba(6, 5, 7, .8)'); pit.addColorStop(0.35, 'rgba(8, 7, 9, .4)');
      pit.addColorStop(1, 'rgba(8, 7, 9, 0)');
      on.fillStyle = pit;
      on.fillRect(-half, -half, size, size);
      for (const [ink, more, off] of [['rgba(188, 180, 170, .2)', 0.2, 1.2], ['rgba(7, 6, 8, .95)', 0, 0]] as const) {
        on.strokeStyle = ink;
        for (const { line, wide } of lines) { HallSpears.crack(on, line, [wide + more, off]); }
      }
    });
  }
  // One of them, thinner the further out.
  private static crack(on: CanvasRenderingContext2D, line: readonly Point[],
    [wide, off]: readonly [number, number]): void {
    for (const [k, [x, y]] of line.entries()) {
      if (!k) { continue; }
      on.beginPath();
      on.moveTo(line[k - 1]![0], line[k - 1]![1] + off);
      on.lineTo(x, y + off);
      on.lineWidth = Math.max(0.7, wide * (1 - (k - 1) / line.length));
      on.stroke();
    }
  }
}
