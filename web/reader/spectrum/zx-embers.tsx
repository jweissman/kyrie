import { useEffect, useRef, useState } from 'react';
import type { ZxGrid } from './zx-grid';
import { ZxSky } from './zx-sky';

// A spark of the embers, where it stands now: its cell (column and row of the grid's), its ink, whether it is BRIGHT,
// and its glyph (a fleck, then a mote as it rises).
export interface ZxSpark { id: number; col: number; row: number; ink: 'yellow' | 'red' | 'white'; bright: boolean;
  glyph: string }

// The embers in the Spectrum's own dress (the owner, 29 November, night: "Can we see the embers in zx somehow? …
// Ideally it's already expressed as an engine hint ('render this page with these options, plus embers if you have
// them')"; OR-4490): the engine's hint (PageHints.backdrop 'embers': the title's) drawn as the machine would,
// sparks rising a whole cell at a time in red and yellow ink on the black paper, a few of them BRIGHT. Each spark a
// character in a cell's attributes, never between cells, never translucent, never blinking: a spark is born yellow
// and cools to red once as it rises, its BRIGHT its own for its whole life, and it goes out at the top. Slow (a cell
// every ZxEmbers.ms), drawn under the box of words and never on the status or the console line, so never over the
// words; still under reduced motion (the sparks as they stand, a tick that does not move). Where the page is hinted
// neither them nor the sky, none.
export class ZxEmbers {
  static readonly ms = 420;
  // Ticks enough for every spark to have come to its row (the tallest screen's rise, twice over).
  static readonly settled = 400;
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
  // The fire let go (PageHints.backdrop 'sky', DR-533): from the tick it was (since), no spark goes out or is born
  // anew. Each one in the air rises on, a cell a tick, to a row of its own and stays there, a star: one block, cooled
  // to white once and never back, its BRIGHT its own still. One waiting below comes up in its turn and does the same.
  // More stand high than low. A spark already above its row stays where it is.
  static stars(grid: Pick<ZxGrid, 'cols' | 'rows'>, tick: number, since: number, low = false): ZxSpark[] {
    const top = low ? Math.ceil(grid.rows * .62) : 1, bottom = grid.rows - 2, rise = bottom - top + 1, sparks: ZxSpark[] = [];
    if (rise < 2 || grid.cols < 2) { return sparks; }
    for (let id = 0; id < ZxEmbers.count(grid); id++) {
      const life = rise + (ZxEmbers.hash(id, 1) % rise), t = since + (ZxEmbers.hash(id, 2) % life), was = t % life;
      // In the air when the fire let go, or come up from the foot once its wait is over.
      const up = was < rise, from = up ? was : 0, begun = up ? since : since + life - was;
      if (tick < begun) { continue; }
      const round = Math.floor(t / life) + (up ? 0 : 1), seed = ZxEmbers.hash(id, 3 + round);
      const own = Math.floor(rise * Math.pow((ZxEmbers.hash(id, 9) % 1000) / 1000, 1.5)), rest = Math.max(from, rise - 1 - own);
      const step = Math.min(rest, from + tick - begun), still = step === rest;
      const drift = Math.floor(step / 5) * ((seed & 1) ? 1 : -1) * ((seed >>> 1) % 2);
      sparks.push({ id, col: (((seed >>> 2) % grid.cols) + drift + grid.cols) % grid.cols, row: bottom - step,
        ink: still ? 'white' : step < rise / 3 ? 'yellow' : 'red', bright: (seed >>> 5) % 4 === 0,
        glyph: still ? '.' : step < rise / 3 ? '*' : step < (rise * 2) / 3 ? '+' : '.' });
    }
    return sparks;
  }
  // The tick, moving at the embers' pace while the page is up; still under reduced motion. One clock for the
  // application's life, as the painted page has one field (EmberLoop): a page drawn anew takes the sparks up where
  // they were, and a sky once settled stays settled from page to page.
  static clock = ZxEmbers.still;
  // The tick the fire was let go at, while it is.
  static let?: number;
  static useTick(): number {
    const [tick, set] = useState(ZxEmbers.clock);
    useEffect(() => {
      if (ZxSky.still()) { return; }
      const timer = setInterval(ZxEmbers.beat.bind(null, set), ZxEmbers.ms);
      return () => clearInterval(timer);
    }, []);
    return tick;
  }
  private static beat(set: (tick: number) => void) { set(++ZxEmbers.clock); }
  // A cell's sixteen of the machine's pixels square: a spark's fleck in it, by its glyph (a star of five blocks, a
  // block of four, a block of one), each block three pixels square, about the cell's middle, on whole pixels.
  static readonly px = 16;
  static readonly flecks: Record<string, [number, number][]> = {
    '*': [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], '+': [[0, 0], [1, 0], [0, 1], [1, 1]], '.': [[0, 0]] };
  // The Spectrum's two levels of each ink (normal and BRIGHT).
  static readonly inks = { red: ['#D70000', '#FF0000'], yellow: ['#D7D700', '#FFFF00'],
    white: ['#D7D7D7', '#FFFFFF'] } as const;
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
  // stars: the fire let go, from the tick the page first says so (long since, where nothing moves: the sky at rest).
  static View({ grid, low = false, stars = false }: { grid: ZxGrid; low?: boolean; stars?: boolean }) {
    const tick = ZxEmbers.useTick(), canvas = useRef<HTMLCanvasElement>(null);
    ZxEmbers.let = stars ? ZxEmbers.let ?? (ZxSky.still() ? tick - ZxEmbers.settled : tick) : undefined;
    const sparks = ZxEmbers.let === undefined ? ZxEmbers.at(grid, tick, low) : ZxEmbers.stars(grid, tick, ZxEmbers.let, low);
    useEffect(() => { if (canvas.current) { ZxEmbers.draw(canvas.current, sparks); } });
    return <canvas ref={canvas} className="zx-embers" data-region="embers" data-sparks={sparks.length} aria-hidden="true"
      {...stars ? { 'data-stars': sparks.filter(s => s.ink === 'white').length } : {}}
      width={grid.cols * ZxEmbers.px} height={grid.rows * ZxEmbers.px} />;
  }
}
