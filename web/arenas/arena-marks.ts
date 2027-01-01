import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaBlows } from './arena-blows';
import type { ArenaLens } from './arena-lens';

// What is drawn over an arena's picture and is no part of it: the outline of what is pointed at, a ring at the feet of
// whoever walks there, and another where they are going. Each keeps its own thickness however near one comes.
export class ArenaMarks {
  private readonly ink = { line: '', glow: '', ground: '' };
  constructor(private readonly on: CanvasRenderingContext2D, private readonly lens: Pick<ArenaLens, 'scale' | 'view'>) {
    const css = getComputedStyle(document.documentElement);
    const [line, glow, ground] = ['--accent', '--accent-glow', '--ground'].map(name => css.getPropertyValue(name).trim());
    this.ink = { line: line!, glow: glow!, ground: ground! };
  }
  cleared(wide: number, tall: number): void {
    this.on.fillStyle = this.ink.ground;
    this.on.fillRect(0, 0, wide, tall);
  }
  // An outline made the canvas's own path, points being the screen's to one of the page's.
  path({ outline, holes = [] }: Pick<Pointed, 'outline' | 'holes'>, points: number): void {
    const { on } = this;
    on.beginPath();
    for (const line of [outline, ...holes]) {
      for (const [i, p] of line.entries()) {
        const [x, y] = this.lens.view(p);
        if (i) { on.lineTo(x * points, y * points); } else { on.moveTo(x * points, y * points); }
      }
      on.closePath();
    }
  }
  // What is drawn next kept within an outline, or off it, until the canvas is restored.
  only(at: Pointed, points: number): void { this.path(at, points); this.on.clip('evenodd'); }
  off(at: Pointed, points: number): void {
    this.path(at, points);
    this.on.rect(0, 0, this.on.canvas.width, this.on.canvas.height);
    this.on.clip('evenodd');
  }
  // A room by its line alone: a tint over so much of the floor only dulls it. The line is the thinner the further off
  // it is seen, or a great thing's is louder than all else.
  outlined(at: Pointed, points: number): void {
    this.path(at, points);
    Object.assign(this.on, { fillStyle: this.ink.glow, strokeStyle: this.ink.line, 
      lineWidth: Math.max(0.75, Math.min(2, this.lens.scale / 20)) * points, lineJoin: 'round' });
    if (at.what !== 'room') { this.on.fill('evenodd'); }
    this.on.stroke();
  }
  // A ring on the floor about a place: as wide as a body there, but never too small to be found from far off, where it
  // is plainest. faint: so much of its strength.
  ring(at: Point, points: number, { wide = 0.55, faint = 1, part, thick = 1 }:
    { wide?: number; faint?: number; part?: number; thick?: number } = {}): void {
    const { lens: { scale } } = this, [x, y] = this.lens.view(at);
    const round = Math.max(wide * 22, wide * scale) * points;
    const full = Math.max(0.28, Math.min(1, 1.25 - scale / 45)) * faint * (thick > 1 ? 0.7 : 1);
    this.round([x * points, y * points, round], points * thick, { globalAlpha: full, part: 1 });
    if (part) { this.round([x * points, y * points, round], points * thick, { globalAlpha: faint * 0.85, part }); }
  }
  private round([x, y, round]: readonly [number, number, number], points: number,
    { globalAlpha, part }: { globalAlpha: number; part: number }): void {
    const { on } = this, top = -Math.PI / 2;
    on.beginPath();
    on.ellipse(x, y, round, round * 0.62, 0, top, top + part * 2 * Math.PI);
    for (const [ink, thick] of [[this.ink.ground, 3.5], [this.ink.line, 1.75]] as const) {
      Object.assign(on, { strokeStyle: ink, lineWidth: thick * points, globalAlpha });
      on.stroke();
    }
    on.globalAlpha = 1;
  }
  // How far a blow goes round before whoever strikes: a band on the floor as far off as it reaches, laid down as it
  // goes and paling.
  swept(at: Point, points: number, { facing, swing }: { facing: number; swing: number }): void {
    const { on, lens } = this, [x, y] = lens.view(at), { reach, wide } = ArenaBlows, unit = lens.scale * points;
    const from = facing + wide, to = from - 2 * wide * Math.min(1, swing * 1.9);
    on.save();
    on.beginPath();
    on.arc(x * points, y * points, reach * unit, from, to, true);
    on.arc(x * points, y * points, reach * unit * 0.72, to, from);
    on.closePath();
    Object.assign(on, { fillStyle: this.ink.line, globalAlpha: 0.34 * (1 - swing) });
    on.fill();
    on.restore();
  }
}
