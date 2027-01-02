import type { Point } from 'kyr-cartographer';
import type { Box } from '../arena-types';
import type { Thing } from '../arena-painter';
import { HallArc } from './hall-arc';
import type { HallBolts, Shown } from './hall-bolts';
import { HallSelves } from './hall-selves';

// The mage's missiles as things upon one sheet (OR-14296): a head, a trail of lights that bends as its path does, what
// it throws on the floor beneath it, and how it breaks. A painter of effects has the same as effects (Thing.mark), and
// draws none of these pictures. Every picture is on the one sheet, made once, since there are sixty in the air.
export class HallGlows {
  // How many points a picture is across, and how many there are to a square; how many steps one breaks in, and how long
  // that is, in milliseconds.
  private static readonly is = { one: 128, unit: 64, steps: 7, lasts: 340 } as const;
  private readonly sheet = HallGlows.drawn();
  private readonly darts = HallGlows.pointed();
  private static readonly none: Box = [0, 0, 0, 0];
  private static box(x: number, y: number): Box { const { one } = this.is; return [x * one, y * one, one, one]; }
  // lit: for a painter with lights. The bare one has a head and its trail in one picture, as each costs it time.
  things({ all, broken }: HallBolts, still: boolean): Thing[] {
    const { steps, lasts } = HallGlows.is, out = all.map(bolt => this.flying(bolt));
    for (const b of broken) {
      const step = Math.floor((still ? 0.25 : b.since / lasts) * steps);
      if (step < steps) { out.push(this.thing(b, HallGlows.box(step, 1), 1)); }
    }
    return out;
  }
  // The missiles that go round whoever plays.
  orbits(all: readonly (readonly Pick<Shown, 'at' | 'up'>[])[]): Thing[] {
    return all.map(one => ({ ...this.thing(one.at(-1)!, HallGlows.box(2, 0), 1, false), glows: true }));
  }
  // A light on the floor about whoever holds a signature, where no painter of effects throws one.
  held([x, y]: Point): Thing { return this.thing({ at: [x, y - 0.01], up: 0 }, HallGlows.box(1, 0), 2.6, false); }
  // Gold, a glint by its own light, which throws none on the floor.
  gold(at: Point, size: number, up: number): Thing {
    return { ...this.thing({ at, up }, HallGlows.glint, 0.42 * Math.max(0.1, size), false), glows: true };
  }
  // One picture for all of them, by which it is known that they are alike (FigureSheet.light).
  private static readonly glint = HallGlows.box(5, 0);
  // A blow that goes on from whoever it was struck at to another: a crooked line of lights, which dies from its first
  // end.
  shares([x, y]: Point, { shares }: HallSelves): Thing[] {
    return shares.flatMap(({ to: [a, b], since }) => Array.from({ length: 9 }, (_, i): Thing => {
      const along = i / 8, off = Math.sin(i * 2.4) * 0.16 * Math.sin(along * Math.PI);
      const size = Math.max(0.05, (0.35 + 0.35 * along) * Math.min(1, 1.6 + along - 2.6 * since / HallSelves.shared));
      return { ...this.thing({ at: [x + (a - x) * along + off, y + (b - y) * along + 0.02], up: 0.55 - 0.3 * along },
        HallGlows.box(2, 0), size, false), glows: true };
    }));
  }
  private thing({ at, up }: Pick<Shown, 'at' | 'up'>, cut: Box, size: number, lights = true): Thing {
    const { one, unit } = HallGlows.is;
    return { key: 'hall/glows', picture: this.sheet, cut, shade: lights ? HallGlows.box(1, 0) : HallGlows.none,
      foot: [one / 2, one / 2], unit: unit / size, at, up, wide: 0.2 };
  }
  private flying(bolt: Shown): Thing {
    return this.dart(bolt, HallArc.way(bolt.arc, bolt.flown / (HallArc.long(bolt.arc) || 1)));
  }
  // The whole of one, the nearest of so many ways that it may fly.
  private dart(bolt: Shown, [x, y]: Point): Thing {
    const { ways, row } = HallGlows.dart, n = (Math.round(Math.atan2(y, x) / 2 / Math.PI * ways) + ways) % ways;
    return { ...this.thing(bolt, HallGlows.box(n % row, Math.floor(n / row)), 1), key: 'hall/darts',
      picture: this.darts, shade: HallGlows.box(0, ways / row) };
  }
  private static readonly dart = { ways: 32, row: 8 } as const;
  private static pointed(): HTMLCanvasElement {
    const { is: { one }, dart: { ways, row } } = this, canvas = Object.assign(document.createElement('canvas'),
      { width: one * row, height: one * (ways / row + 1) }), on = canvas.getContext('2d')!;
    for (let n = 0; n < ways; n++) {
      this.at(on, [n % row, Math.floor(n / row)], () => {
        on.rotate(n / ways * 2 * Math.PI);
        for (const [far, size] of [[44, 0.5], [32, 0.64], [18, 0.8]] as const) {
          on.save();
          on.translate(-far, 0);
          on.scale(size, size);
          this.glow(on, 22, HallGlows.inks.trail);
          on.restore();
        }
        this.glow(on, 30, HallGlows.inks.head);
      });
    }
    this.at(on, [0, ways / row], () => { this.glow(on, 62, HallGlows.inks.floor); });
    return canvas;
  }
  private static readonly inks = {
    head: [[0, '#ffffff'], [0.24, '#fdf0ff'], [0.4, 'rgba(206, 130, 255, .85)'], [1, 'rgba(140, 60, 240, 0)']],
    floor: [[0, 'rgba(190, 120, 255, .42)'], [0.4, 'rgba(160, 90, 250, .2)'], [1, 'rgba(140, 70, 240, 0)']],
    trail: [[0, 'rgba(250, 226, 255, .95)'], [0.35, 'rgba(200, 120, 255, .7)'], [1, 'rgba(130, 50, 230, 0)']],
  } as const;
  // In the page's own memory, since it is drawn from there for the card's sheet: to have it back from the card took the
  // page a tenth of a second.
  private static drawn(): HTMLCanvasElement {
    const { one, steps } = this.is, canvas = Object.assign(document.createElement('canvas'),
      { width: one * steps, height: one * 3 }), on = canvas.getContext('2d', { willReadFrequently: true })!;
    this.at(on, [0, 0], () => { this.glow(on, 30, HallGlows.inks.head); });
    this.at(on, [1, 0], () => { this.glow(on, 62, HallGlows.inks.floor); });
    this.at(on, [2, 0], () => { this.glow(on, 22, HallGlows.inks.trail); });
    this.at(on, [3, 0], () => {
      for (const [wide, ink] of [[9, 'rgba(120, 170, 255, .22)'], [4, 'rgba(190, 220, 255, .6)'], [1.5, '#f2f8ff']] as const) {
        Object.assign(on, { strokeStyle: ink, lineWidth: wide });
        on.beginPath();
        on.ellipse(0, 0, 44, 17, 0, 0, 7);
        on.stroke();
      }
    });
    this.at(on, [5, 0], () => { this.glow(on, 60, [[0, '#fffbe6'], [0.2, '#ffe08a'], [0.34, 'rgba(250, 184, 66, .85)'],
      [0.5, 'rgba(232, 156, 56, .16)'], [1, 'rgba(220, 120, 20, 0)']]); });
    for (let n = 0; n < steps; n++) {
      this.at(on, [n, 1], () => { this.breaks(on, n / steps); });
      this.at(on, [n, 2], () => { this.scorch(on, n / steps); });
    }
    return canvas;
  }
  private static at(on: CanvasRenderingContext2D, [x, y]: Point, draw: () => void): void {
    on.save();
    on.translate((x + 0.5) * this.is.one, (y + 0.5) * this.is.one);
    draw();
    on.restore();
  }
  // Darker than the floor, ragged at its edge, and what is left of the light in it while it is new.
  private static scorch(on: CanvasRenderingContext2D, part: number): void {
    on.globalAlpha = (1 - part) ** 0.7;
    for (let i = 0; i < 9; i++) {
      const turn = i * 2.39996, far = 5 * Math.sqrt(i);
      on.save();
      on.translate(Math.cos(turn) * far, Math.sin(turn) * far * 0.8);
      this.glow(on, 26 - i, [[0, 'rgba(8, 5, 14, .34)'], [0.6, 'rgba(8, 5, 14, .18)'], [1, 'rgba(8, 5, 14, 0)']]);
      on.restore();
    }
    on.globalAlpha = (1 - part) ** 2.5;
    this.glow(on, 24, [[0, 'rgba(226, 170, 255, .7)'], [0.5, 'rgba(160, 90, 250, .3)'], [1, 'rgba(140, 60, 240, 0)']]);
  }
  // A light that goes out from where it struck, and eight points of it that fly.
  private static breaks(on: CanvasRenderingContext2D, part: number): void {
    const out = 1 - (1 - part) ** 2;
    on.globalAlpha = 1 - part;
    this.glow(on, 16 + 26 * out, [[0, part < 0.5 ? '#fff6ff' : 'rgba(226, 170, 255, .5)'], [0.4, 'rgba(206, 130, 255, .8)'],
      [1, 'rgba(140, 60, 240, 0)']]);
    Object.assign(on, { strokeStyle: '#f6dcff', lineCap: 'round', lineWidth: 4 * (1 - part) + 1 });
    for (let i = 0; i < 8; i++) {
      const turn = i / 8 * 2 * Math.PI + (i % 3) * 0.2, far = 12 + (38 + 10 * (i % 2)) * out, long = 15 * (1 - part);
      on.beginPath();
      on.moveTo(Math.cos(turn) * far, Math.sin(turn) * far);
      on.lineTo(Math.cos(turn) * (far + long), Math.sin(turn) * (far + long));
      on.stroke();
    }
  }
  private static glow(on: CanvasRenderingContext2D, far: number, inks: readonly (readonly [number, string])[]): void {
    const light = on.createRadialGradient(0, 0, 0, 0, 0, far);
    for (const [at, ink] of inks) { light.addColorStop(at, ink); }
    on.fillStyle = light;
    on.fillRect(-far, -far, far * 2, far * 2);
  }
}
