import { useEffect, useRef, useState } from 'react';
import type { ZxGrid } from './zx-grid';
import { ZxSky } from './zx-sky';

// A spark of the embers, where it stands now: its cell (column and row of the grid's), its ink, whether it is BRIGHT,
// and its glyph (a fleck, then a mote as it rises).
export interface ZxSpark { id: number; col: number; row: number; ink: 'yellow' | 'red'; bright: boolean; glyph: string }

// The embers in the Spectrum's own dress (the owner, 29 November, night: "Can we see the embers in zx somehow? …
// Ideally it's already expressed as an engine hint ('render this page with these options, plus embers if you have
// them')"; OR-4490): the engine's hint (PageHints.backdrop 'embers': the title, New Game) drawn as the machine would,
// sparks rising a whole cell at a time in red and yellow ink on the black paper, a few of them BRIGHT. Each spark a
// character in a cell's attributes, never between cells, never translucent, never blinking: a spark is born yellow
// and cools to red once as it rises, its BRIGHT its own for its whole life, and it goes out at the top. Slow (a cell
// every ZxEmbers.ms), drawn under the box of words and never on the status or the console line, so never over the
// words; still under reduced motion (the sparks as they stand, a tick that does not move). Where the page is hinted
// no embers, none.
export class ZxEmbers {
  static readonly ms = 420;
  // The tick drawn under reduced motion: the field as it stands, never moving.
  static readonly still = 17;
  // One spark to about every three columns.
  static count(grid: Pick<ZxGrid, 'cols'>): number { return Math.max(4, Math.round(grid.cols / 3)); }
  // A whole number from a spark's identity and a salt, the same every time (no stream of draws: keyed by identity).
  static hash(id: number, salt: number): number {
    let h = (id + 1) * 374761393 + salt * 668265263;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  // Every spark at a tick: each rises from the row above the console line to the row under the status line, a cell a
  // tick, then waits its turn below and rises again from another column; a drift of a column now and then, as the air
  // moves it. Only the rows between the status line and the console line.
  // low: they go out at two fifths of the way up, under a page that is its name and its rows (ZxParts.named).
  static at(grid: Pick<ZxGrid, 'cols' | 'rows'>, tick: number, low = false): ZxSpark[] {
    const top = low ? Math.ceil(grid.rows * .62) : 1, bottom = grid.rows - 2, rise = bottom - top + 1, sparks: ZxSpark[] = [];
    if (rise < 2 || grid.cols < 2) { return sparks; }
    for (let id = 0; id < ZxEmbers.count(grid); id++) {
      const life = rise + (ZxEmbers.hash(id, 1) % rise), phase = ZxEmbers.hash(id, 2) % life, t = tick + phase;
      const round = Math.floor(t / life), step = t % life;
      if (step >= rise) { continue; }
      const seed = ZxEmbers.hash(id, 3 + round), drift = Math.floor(step / 5) * ((seed & 1) ? 1 : -1) * ((seed >>> 1) % 2);
      const col = (((seed >>> 2) % grid.cols) + drift + grid.cols) % grid.cols;
      sparks.push({ id, col, row: bottom - step, ink: step < rise / 3 ? 'yellow' : 'red', bright: (seed >>> 5) % 4 === 0,
        glyph: step < rise / 3 ? '*' : step < (rise * 2) / 3 ? '+' : '.' });
    }
    return sparks;
  }
  // The tick, moving at the embers' pace while the page is up; still under reduced motion.
  static useTick(): number {
    const [tick, set] = useState(ZxEmbers.still);
    useEffect(() => {
      if (ZxSky.still()) { return; }
      const timer = setInterval(() => set(t => t + 1), ZxEmbers.ms);
      return () => clearInterval(timer);
    }, []);
    return tick;
  }
  // A cell's sixteen of the machine's pixels square: a spark's fleck in it, by its glyph (a star of five blocks, a
  // block of four, a block of one), each block three pixels square, about the cell's middle, on whole pixels.
  static readonly px = 16;
  static readonly flecks: Record<string, [number, number][]> = {
    '*': [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], '+': [[0, 0], [1, 0], [0, 1], [1, 1]], '.': [[0, 0]] };
  // The Spectrum's two levels of each ink (normal and BRIGHT).
  static readonly inks = { red: ['#D70000', '#FF0000'], yellow: ['#D7D700', '#FFFF00'] } as const;
  static draw(canvas: HTMLCanvasElement, sparks: ZxSpark[]) {
    const g = canvas.getContext('2d');
    if (!g) { return; }
    g.clearRect(0, 0, canvas.width, canvas.height);
    const px = ZxEmbers.px, b = 3;
    for (const s of sparks) {
      g.fillStyle = ZxEmbers.inks[s.ink][s.bright ? 1 : 0];
      for (const [x, y] of ZxEmbers.flecks[s.glyph] ?? []) {
        g.fillRect(s.col * px + 6 + x * b, s.row * px + 6 + y * b, b, b);
      }
    }
  }
  // The field, under everything else of the screen, on a canvas of the machine's pixels (never a colour of the page's
  // sheets: the embers are an instrument's, as the paintings are): each spark its fleck in its cell, in its ink.
  static View({ grid, low = false }: { grid: ZxGrid; low?: boolean }) {
    const tick = ZxEmbers.useTick(), canvas = useRef<HTMLCanvasElement>(null), sparks = ZxEmbers.at(grid, tick, low);
    useEffect(() => { if (canvas.current) { ZxEmbers.draw(canvas.current, sparks); } });
    return <canvas ref={canvas} className="zx-embers" data-region="embers" data-sparks={sparks.length} aria-hidden="true"
      width={grid.cols * ZxEmbers.px} height={grid.rows * ZxEmbers.px} />;
  }
}
