import type { Point } from 'kyr-cartographer';
import { ArenaLens } from './arena-lens';
import { ArenaTiles } from './arena-tiles';
import type { Arena, Pointed } from './arena-types';

// An arena on the page: its picture as the lens sees it, and over it the outline of whatever is pointed at, which
// keeps its own thickness however near one comes. It is drawn only while something of it changes.
export class ArenaView {
  readonly lens: ArenaLens;
  private readonly canvas = document.createElement('canvas');
  private readonly on = this.canvas.getContext('2d', { alpha: false })!;
  private readonly ink = { line: '', glow: '', ground: '' };
  tiles?: ArenaTiles;
  private at?: Pointed;
  private size: [number, number] = [1, 1];
  // The screen's points to one of the page's: no more than two, past which nothing is seen but the cost.
  private points = 1;
  private frame = 0;
  private last = 0;
  // How many bytes of picture are held at the most: less on a phone, which has less to give.
  private static ceiling(): number { return (matchMedia('(pointer: coarse)').matches ? 48 : 96) * 2 ** 20; }
  // moved: told on every frame in which the view itself moves.
  constructor(readonly box: HTMLElement, private readonly moved: () => void) {
    const css = getComputedStyle(document.documentElement), ink = (name: string) => css.getPropertyValue(name).trim();
    Object.assign(this.ink, { line: ink('--accent'), glow: ink('--accent-glow'), ground: ink('--ground') });
    this.lens = new ArenaLens(matchMedia('(prefers-reduced-motion: reduce)').matches);
    box.append(this.canvas);
    new ResizeObserver(() => { this.sized(); this.lens.fit(this.size); this.wake(); }).observe(box);
  }
  private sized(): void {
    this.size = [this.box.clientWidth, this.box.clientHeight];
    this.points = Math.min(2, window.devicePixelRatio || 1);
    [this.canvas.width, this.canvas.height] = [Math.round(this.size[0] * this.points), Math.round(this.size[1] * this.points)];
  }
  async show(arena: Arena): Promise<void> {
    const tiles = new ArenaTiles(arena, ArenaView.ceiling(), this.wake.bind(this));
    await tiles.ready();
    this.tiles?.drop();
    this.tiles = tiles;
    this.at = undefined;
    this.sized();
    this.lens.of(arena.box, this.size);
    this.wake();
  }
  // Something outlined, or nothing.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  // The next frame asked for, if none is.
  wake(): void { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); }
  private drawn(now: number): void {
    const ms = Math.min(50, this.last ? now - this.last : 16), moved = this.lens.step(ms);
    this.frame = 0;
    if (!this.tiles) { return; }
    if (moved) { this.moved(); }
    this.on.fillStyle = this.ink.ground;
    this.on.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const more = this.tiles.draw(this.on, this.lens, this.size, this.points);
    this.outlined();
    this.last = more || this.lens.moving ? now : 0;
    if (this.last) { this.wake(); }
  }
  private outlined(): void {
    const { on, at, points } = this;
    if (!at) { return; }
    on.beginPath();
    for (const line of [at.outline, ...at.holes ?? []]) {
      for (const [i, p] of line.entries()) {
        const [x, y] = this.lens.view(p) as Point;
        if (i) { on.lineTo(x * points, y * points); } else { on.moveTo(x * points, y * points); }
      }
      on.closePath();
    }
    Object.assign(on, { fillStyle: this.ink.glow, strokeStyle: this.ink.line, lineWidth: 2 * points, lineJoin: 'round' });
    on.fill('evenodd');
    on.stroke();
  }
}
