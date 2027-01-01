import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import type { Thing } from '../arena-painter';
import type { Box } from '../arena-types';
import { HallFlights, type Down, type Flying } from './hall-flights';
import { HallHung, type Hanging } from './hall-hung';
import { HallRats, type Rat } from './hall-rats';

// Arrows as they fly and as they are left, and the thin line along the floor that says where one is about to go
// (OR-14334): wood, steel and feathers, each drawn the nearest of so many ways that it may lie, with no light of its
// own.
export class HallShafts {
  // ways: how many ways one may lie, so many to a row; one: how many points a picture is across; unit: how many there
  // are to a square; long: how long an arrow is, in squares.
  private static readonly is = { ways: 32, row: 16, one: 104, unit: 96, long: 0.58 } as const;
  // Whose rows are whose: the whole arrow, one with its head in something, its shadow, and a length of the line. That
  // is the same both ways about, and lies in so many more, or it would be seen to be made of lengths.
  private static readonly rows = { whole: 0, in: 2, shade: 4, aim: 6 } as const;
  private static readonly finer = 4;
  private static readonly none: Box = [0, 0, 0, 0];
  // In the last of the draw the line is seen, in milliseconds.
  private static readonly warns = 333;
  private readonly sheet = HallShafts.drawn();
  private static box(what: keyof typeof HallShafts.rows, turn: number): Box {
    const { is: { row, one }, rows } = HallShafts, [all, many] = HallShafts.many(what);
    const n = (Math.round(turn / 2 / Math.PI * all) % many + many) % many;
    return [n % row * one, (rows[what] + Math.floor(n / row)) * one, one, one];
  }
  // How many ways one of them may lie in all, and how many of those are drawn.
  private static many(what: keyof typeof HallShafts.rows): readonly [all: number, drawn: number] {
    const { is: { ways }, finer } = HallShafts;
    return what === 'aim' ? [ways * finer, ways * finer / 2] : [ways, ways];
  }
  // As it is seen on the page: which way, and how long to what it is, going so along the floor and climbing so steeply.
  private static seen([x, y]: Point, climbs: number): { turn: number; long: number } {
    const all = Math.hypot(1, climbs), [across, down] = [x / all, (y - climbs) / all];
    return { turn: Math.atan2(down, across), long: Math.max(0.5, Math.min(1.25, Math.hypot(across, down))) };
  }
  private laid(at: Point, up: number, { cut, shade = HallShafts.none, long = 1 }:
  { cut: Box; shade?: Box; long?: number }): Thing {
    const { one, unit } = HallShafts.is;
    return { key: 'hall/shafts', picture: this.sheet, cut, shade, foot: [one / 2, one / 2], unit: unit / long, at, up,
      wide: 0.3 };
  }
  flies(shot: Flying): Thing {
    const { up, climbs } = HallFlights.arc(shot), { turn, long } = HallShafts.seen(shot.way, climbs), [x, y] = shot.way;
    return this.laid(shot.at, up, { cut: HallShafts.box('whole', turn), long,
      shade: HallShafts.box('shade', Math.atan2(y, x)) });
  }
  // One that hangs in the air, or falls out of it.
  hangs(one: Hanging): Thing {
    const { up, turn } = HallHung.now(one), { long } = HallShafts.seen([Math.cos(turn), Math.sin(turn)], 0);
    return this.laid(one.at, up, { cut: HallShafts.box('whole', turn), long, shade: HallShafts.box('shade', turn) });
  }
  // One that is in the floor, a wall or somebody. It shrinks away at the last, as nothing here can fade.
  left({ way, up, at, in: where, since, turned, lies }: Down, you: { at: Point; facing: number }): Thing {
    const small = Math.max(0.05, Math.min(1, (HallFlights.lasts.arrow[where] - since) / 250));
    if (lies !== undefined) { return this.laid(at, 0.02, { cut: HallShafts.box('whole', lies), long: small }); }
    const now = turned === undefined ? Math.atan2(way[1], way[0]) : you.facing + turned;
    const go: Point = [Math.cos(now), Math.sin(now)];
    const climbs = where === 'floor' ? go[1] < -0.3 ? -0.6 : -1.1 : -0.15, { turn, long } = HallShafts.seen(go, climbs);
    const on: Point = turned === undefined ? at : [you.at[0] - go[0] * 0.13, you.at[1] - go[1] * 0.13];
    return this.laid(on, up, { cut: HallShafts.box('in', turn), long: long * small });
  }
  // From each who is about to let an arrow go to whoever plays, a length of the line to a square.
  aims(foes: ReadonlyMap<number, Rat>, [x, y]: Point): Thing[] {
    const out: Thing[] = [];
    for (const rat of foes.values()) {
      const ready = (HallShooters.shoots(rat.kind)?.ready ?? 0) * 1000;
      if (rat.draws === undefined || rat.dead !== undefined || rat.draws < ready - HallShafts.warns) { continue; }
      const [fx, fy] = HallRats.seen(rat), far = Math.hypot(x - fx, y - fy), turn = Math.atan2(y - fy, x - fx);
      const [dx, dy] = [Math.cos(turn), Math.sin(turn)], shade = HallShafts.box('aim', turn);
      for (let on = 1; on < far; on++) {
        out.push(this.laid([fx + dx * on, fy + dy * on], 0, { cut: HallShafts.none, shade }));
      }
    }
    return out;
  }
  private static drawn(): HTMLCanvasElement {
    const { is: { row, one }, rows } = this, tall = (rows.aim + this.many('aim')[1] / row) * one;
    const canvas = Object.assign(document.createElement('canvas'), { width: one * row, height: tall });
    const on = canvas.getContext('2d', { willReadFrequently: true })!;
    for (const [what, draws] of [['whole', this.arrow.bind(this, 0)], ['in', this.arrow.bind(this, 0.3)],
      ['shade', this.shade], ['aim', this.line]] as const) {
      const [all, many] = this.many(what);
      for (let n = 0; n < many; n++) {
        const turn = n / all * 2 * Math.PI, [x, y] = this.box(what, turn);
        on.save();
        on.translate(x + one / 2, y + one / 2);
        on.rotate(turn);
        draws(on);
        on.restore();
      }
    }
    return canvas;
  }
  // deep: how much of it is in whatever it is in, from its head back; its middle is then where it goes in.
  private static arrow(deep: number, on: CanvasRenderingContext2D): void {
    const { long, unit } = HallShafts.is, all = long * unit, end = deep ? 0 : all / 2,
      tail = end - all * (1 - deep);
    for (const [ink, wide] of [['#1d150d', 4], ['#c9a672', 2.2]] as const) {
      on.fillStyle = ink;
      on.fillRect(tail, -wide / 2, end - tail, wide);
    }
    if (!deep) { HallShafts.filled(on, '#cfd3d6', [[end + 3, 0], [end - 7, -3.4], [end - 5, 0], [end - 7, 3.4]]); }
    // Three feathers, of which two are seen, each notched.
    for (const s of [-1, 1]) {
      HallShafts.filled(on, s < 0 ? '#e6dfcd' : '#b9ae98', [[tail + 13, s * 0.6], [tail + 9, s * 4], [tail - 1, s * 4.4],
        [tail + 2, s * 0.6]]);
    }
  }
  private static filled(on: CanvasRenderingContext2D, ink: string, all: readonly Point[]): void {
    on.beginPath();
    for (const [x, y] of all) { on.lineTo(x, y); }
    on.closePath();
    Object.assign(on, { fillStyle: ink, strokeStyle: '#1d150d', lineWidth: 1.2, lineJoin: 'round' });
    on.stroke();
    on.fill();
  }
  private static shade(this: void, on: CanvasRenderingContext2D): void {
    const all = HallShafts.is.long * HallShafts.is.unit;
    on.fillStyle = 'rgba(6, 6, 10, .22)';
    on.fillRect(-all / 2, -2, all, 4);
  }
  // A square's length of it, and no more, or there would be a knot where two meet.
  private static line(this: void, on: CanvasRenderingContext2D): void {
    const { unit } = HallShafts.is;
    on.fillStyle = 'rgba(236, 228, 206, .42)';
    on.fillRect(-unit / 2, -1.5, unit, 3);
  }
}
