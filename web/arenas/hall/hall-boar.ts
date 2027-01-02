import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';
import type { Body, Thing } from '../arena-painter';
import type { Box } from '../arena-types';
import { HallDangers } from './hall-dangers';
import type { Rat } from './hall-rats';

// What a boar is at, as the page carries it by the frame, in milliseconds: since when, and for how long; which way;
// its line, from where to where, how wide, and since when that is marked; and its run, and where it met a wall.
export interface Boar { does?: 'lowers' | 'rushes' | 'lies' | undefined; since: number; lasts: number; way: Point;
  line?: { from: Point; to: Point; wide: number; since: number } | undefined;
  ran?: { from: Point; to: Point; lasts: number; since: number } | undefined;
  met?: { at: Point; since: number } | undefined }

// The boar that charges (DR-772, OR-14438): its head goes down, a plain line is on the floor for as long as it is yet
// to be run along, dust flies up behind it, and by a wall it goes down on its knees and sways. None of it flashes.
export class HallBoar {
  // For how long its head goes down and how far, as a part of a blow (BeastPlayed.blow); how far its legs give under
  // it, as a part of a fall, how soon they do and how soon it is up again; and how far its head sways, and how often.
  private static readonly is = { lowers: 260, low: 0.18, gives: 0.3, falls: 160, rises: 380, sways: 0.13,
    often: 260 } as const;
  // How long dust is seen, how often some of it flies up, and how wide; and for how long the line takes to be drawn.
  private static readonly dust = { lasts: 460, each: 65, wide: 0.55, thick: 0.5 } as const;
  private static readonly draws = 200;
  static hears(rat: Rat, r: Happening): void {
    const was = rat.boar;
    if (r.kind === 'lowers') {
      rat.boar = { ...was, does: 'lowers', since: 0, lasts: r.up * 1000, way: r.way };
      return;
    }
    if (!was) { return; }
    if (r.kind === 'lines') {
      was.way = [r.to[0] - r.at[0], r.to[1] - r.at[1]];
      was.line = { from: r.at, to: r.to, wide: r.wide, since: 0 };
    }
    if (r.kind === 'rushes') {
      const lasts = r.lasts * 1000;
      Object.assign(was, { does: 'rushes', since: 0, lasts, ran: { from: r.at, to: r.to, lasts, since: 0 } });
    }
    if (r.kind === 'crashes') {
      const [x, y] = r.at, far = was.line?.wide ?? 0.7;
      Object.assign(was, { does: 'lies', since: 0, lasts: r.lasts * 1000, line: undefined,
        met: { at: [x + r.way[0] * far, y + r.way[1] * far], since: 0 } });
    }
  }
  // Held, or thrown, or dead: whatever it was at is over.
  static stops({ boar }: Rat): void { if (boar) { [boar.does, boar.line] = [undefined, undefined]; } }
  static on(rat: Rat, ms: number): void {
    const { boar } = rat;
    if (!boar) { return; }
    boar.since += ms;
    if (boar.line) { boar.line.since += ms; }
    if (boar.ran) { boar.ran.since += ms; }
    if (boar.met) { boar.met.since += ms; }
    if (rat.held && boar.does !== 'lies') { HallBoar.stops(rat); }
    // What comes next is told as it does; a little is let go by for that.
    if (boar.does && boar.since > boar.lasts + (boar.does === 'lowers' ? 120 : 0)) { HallBoar.stops(rat); }
  }
  static faces({ boar }: Rat): Point | undefined { return boar?.does ? boar.way : undefined; }
  static body({ boar, dead, flies }: Rat, how: Body): Body {
    if (!boar?.does || dead !== undefined || flies) { return how; }
    const { is } = HallBoar, { does, since, lasts } = boar;
    if (does === 'rushes') { return { ...how, pace: 1, swing: 0 }; }
    if (does === 'lowers') {
      return { ...how, pace: 0, swing: is.low * Math.max(0.01, Math.min(1, since / is.lowers)) };
    }
    const down = Math.min(1, since / is.falls, Math.max(0, lasts - since) / is.rises);
    return { ...how, pace: 0, swing: 0, lies: Math.max(0.01, is.gives * down), hurt: 0,
      facing: how.facing + is.sways * down * Math.sin(since / is.often) };
  }
  // What flies up behind it as it runs, and from the wall that it meets.
  static marks(rats: ReadonlyMap<number, Rat>, still: boolean): Effect[] {
    const out: Effect[] = [], { lasts: long, each, wide, thick } = HallBoar.dust;
    for (const [n, { boar: { ran, met } = {} }] of rats) {
      if (met) {
        for (const one of HallDangers.dust(`boar/${n}`, met.at, { wide: 1.3, since: met.since, still })) { out.push(one); }
      }
      if (!ran || still || ran.since > ran.lasts + long) { continue; }
      const { from: [x, y], to: [a, b], lasts, since } = ran, last = Math.floor(Math.min(since, lasts) / each);
      for (let i = Math.max(0, Math.ceil((since - long) / each)); i <= last; i++) {
        const part = i * each / (lasts || 1), at: Point = [x + (a - x) * part, y + (b - y) * part];
        const aside = (i % 2 ? 1 : -1) / 20, way: Point = [aside * (y - b), aside * (a - x)];
        const puff = BlowMarks.puff({ key: `boar/${n}/${i}`, at, up: 0.08, way, wide, since: (since - i * each) / 1000, lies: 0.6 });
        if (puff) { out.push({ ...puff, strong: (puff.strong ?? 1) * thick }); }
      }
    }
    return out;
  }
  // How a line is drawn: in how many ways it may lie, so many to a row; how many points a square's length of it is
  // given, and how many there are to a square.
  private static readonly sheet = { ways: 128, row: 16, one: 120, unit: 64 } as const;
  private static readonly none: Box = [0, 0, 0, 0];
  // Made as the first of them lowers its head, and kept.
  private made?: HTMLCanvasElement;
  // The line of each, a square's length at a time, from before it to where it ends; it is drawn out from it as it is
  // marked, and is behind it no more once it runs.
  things(rats: ReadonlyMap<number, Rat>, still: boolean): Thing[] {
    return [...rats.values()].flatMap(({ boar, at, dead }) => boar?.line && dead === undefined
      ? this.line(boar.line, { at, drawn: still ? 1 : Math.min(1, boar.line.since / HallBoar.draws) }) : []);
  }
  private line({ from, to, wide }: NonNullable<Boar['line']>, { at, drawn }: { at: Point; drawn: number }): Thing[] {
    const { sheet: { ways, row, one, unit }, none } = HallBoar, [x, y] = from, far = Math.hypot(to[0] - x, to[1] - y);
    if (!far) { return []; }
    const way: Point = [(to[0] - x) / far, (to[1] - y) / far];
    const turn = Math.atan2(way[1], way[0]) / 2 / Math.PI * ways, foot = [one / 2, one / 2] as const;
    const picture = this.made ??= HallBoar.drawn(wide);
    const n = (Math.round(turn) + ways) % ways, shade: Box = [n % row * one, Math.floor(n / row) * one, one, one];
    const gone = (at[0] - x) * way[0] + (at[1] - y) * way[1], out: Thing[] = [];
    for (let on = wide + 0.5; on <= (far + wide) * drawn; on++) {
      if (on < gone + wide) { continue; }
      const place: Point = [x + way[0] * on, y + way[1] * on];
      out.push({ key: 'hall/boar', picture, cut: none, shade, foot, unit, at: place, up: 0, wide: 0.9 });
    }
    return out;
  }
  // A square's length of it: its two edges, and a mark between them of the way that it goes.
  private static drawn(wide: number): HTMLCanvasElement {
    const { ways, row, one, unit } = this.sheet, half = wide * unit;
    const canvas = Object.assign(document.createElement('canvas'), { width: one * row, height: one * ways / row });
    const on = canvas.getContext('2d', { willReadFrequently: true })!;
    for (let n = 0; n < ways; n++) {
      on.save();
      on.translate((n % row + 0.5) * one, (Math.floor(n / row) + 0.5) * one);
      on.rotate(n / ways * 2 * Math.PI);
      // Dark beside the light, or it would not be seen on pale stone.
      for (const [ink, thick] of [['rgba(26, 16, 12, .5)', 7], ['rgba(240, 217, 176, .7)', 3]] as const) {
        on.fillStyle = ink;
        for (const side of [-1, 1]) { on.fillRect(-unit / 2, side * half - thick / 2, unit, thick); }
      }
      for (const [ink, lineWidth] of [['rgba(26, 16, 12, .4)', 8], ['rgba(206, 78, 52, .7)', 4]] as const) {
        Object.assign(on, { strokeStyle: ink, lineWidth, lineJoin: 'miter' });
        on.beginPath();
        on.moveTo(-9, -half * 0.5); on.lineTo(9, 0); on.lineTo(-9, half * 0.5);
        on.stroke();
      }
      on.restore();
    }
    return canvas;
  }
}
