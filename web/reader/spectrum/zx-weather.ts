import type { AirLevels } from '../../../src/presentation/atmosphere';
import type { ZxCell, ZxScreen } from './zx-filter';

// The weather and the night drawn the Spectrum's way, on the filtered painting's own cells (the owner, 29 November,
// night: "atmospheric effects (pixel value dragging for dripping rain) would be more plausible on the spectrum ...
// make a storm come in or night overwhelm you"): never an overlay, a fade or an alpha, only what the machine could do,
// a pixel its cell's ink or its paper and a cell's attributes changed. Pure, on the filter's screen (ZxFilter.screen),
// so that the page draws it on its canvas every tick and a spec draws it on a known screen.
// - Night: the cells' attributes stepped down, BRIGHT off first and then ink and paper toward blue and black, cell by
//   cell from the edges inward as the darkness grows (a cell's step: the darkness, less how far in it stands, a whole
//   step at a time), so that night closes in from the screen's sides and overwhelms it.
// - Rain: drops falling down the screen in short trails, a few pixels a cell, slow and steady: each drop's trail its
//   cells' fewer colour (ink on a cell mostly paper, paper on one mostly ink) and the pixel over it the one above
//   dragged down after it (the owner's "pixel value dragging"), always the ink or the paper of the cell it falls
//   through. A storm's are more, longer and
//   driven aslant by its wind.
// - Snow: single pixels drifting down slowly, each the paler of its cell's two colours, wandering a pixel or two.
// - Fog: the painting's lower cells given a pale paper over their ink (each cell's paler colour made the mist's white,
//   and its darker pixels given that colour, more of them the lower), by an ordered threshold that drifts slowly
//   along: the lower screen whitening into mist, as dark as the night has made it.
// No flash, ever: nothing is lit that was not (no lightning), and every change is a step of the ink or the paper.
// t: the ticks (25 a second), 0 for a still screen (under reduced motion: the weather a still texture).
export class ZxWeather {
  static readonly rate = 25;
  // Each colour a step toward the night, always darker (the Spectrum's colours are numbered by their lightness: black,
  // blue, red, magenta, green, cyan, yellow, white): white and yellow to cyan (moonlight), the rest to blue, blue to
  // black.
  static readonly ladder = [0, 0, 1, 1, 1, 1, 5, 5] as const;
  // A colour's lightness, for the paler of a cell's two: its number.
  static readonly lightness = [0, 1, 2, 3, 4, 5, 6, 7] as const;
  static readonly most = 5;
  // Drops a cell at the fullest rain (a storm's), and the length of a drop's trail and its fall a tick, in pixels.
  static readonly drops = 0.3;
  // Streaks a column of cells at the fullest rain, how many cells long, and the ticks a streak takes to fall a cell.
  static readonly streaked = 0.4;
  static readonly long = 3;
  static readonly flakes = 0.7;
  // The 4×4 Bayer thresholds, for the fog.
  static readonly bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  // The screen with the air drawn on it (into out where given, its arrays reused).
  static draw(base: ZxScreen, air: AirLevels, t: number, out?: ZxScreen): ZxScreen {
    const { width, height } = base, n = width * height;
    const to: ZxScreen = out && out.pixels.length === n ? out
      : { width, height, pixels: new Uint8Array(n), cells: base.cells.map(c => ({ ...c })) };
    ZxWeather.night(base, air.dark, to);
    if (air.fog > 0) { ZxWeather.fog(to, air, t); }
    if (air.rain > 0) {
      ZxWeather.streaks(to, { rain: air.rain, storm: air.storm, wind: air.wind }, t);
      ZxWeather.rain(base, to, { rain: air.rain, storm: air.storm, wind: air.wind }, t);
    }
    if (air.snow > 0) { ZxWeather.snow(to, air.snow, t); }
    return to;
  }
  // Whether anything of the air is drawn at all (else the painting stands as it was filtered).
  static drawn(air: AirLevels): boolean { return air.dark > 0 || air.fog > 0 || air.rain > 0 || air.snow > 0; }
  // A cell's step of the dark: a whole step more where it stands nearer the screen's sides (its rank from the edge,
  // with a little of its own, so that the dark comes cell by cell and not in rings).
  static step(dark: number, cx: number, cy: number, grid: { cols: number; rows: number }): number {
    if (dark <= 0) { return 0; }
    const side = Math.min(cx, grid.cols - 1 - cx, cy, grid.rows - 1 - cy);
    const edge = side / Math.max(1, Math.min(grid.cols, grid.rows) / 2);
    const own = (ZxWeather.hash(cx * 131 + cy * 7919) % 1000) / 1000;
    const rank = Math.max(0.02, Math.min(0.98, 0.75 * Math.min(1, edge) + 0.25 * own));
    return Math.max(0, Math.min(ZxWeather.most, Math.floor(dark + 1 - rank)));
  }
  // A cell's attributes at a step of the dark.
  static stepped(cell: ZxCell, step: number, out: ZxCell): ZxCell {
    out.bright = step >= 1 ? false : cell.bright;
    out.paper = step >= 5 ? 0 : ZxWeather.down(cell.paper, step >= 4 ? 2 : step >= 2 ? 1 : 0);
    out.ink = ZxWeather.down(cell.ink, ZxWeather.inked(step));
    return out;
  }
  // A colour stepped down the ladder a number of times.
  static down(colour: number, times: number): number {
    for (let i = 0; i < times; i++) { colour = ZxWeather.ladder[colour]!; }
    return colour;
  }
  // Every cell's attributes stepped by the dark, and its pixels redrawn as its new ink or paper.
  private static night(base: ZxScreen, dark: number, to: ZxScreen) {
    const { width, height } = base, cols = width >> 3, rows = height >> 3;
    for (let cy = 0, k = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++, k++) {
        const was = base.cells[k]!;
        const now = ZxWeather.stepped(was, ZxWeather.step(dark, cx, cy, { cols, rows }), to.cells[k]!);
        for (let y = cy * 8, end = y + 8; y < end; y++) {
          for (let x = cx * 8, i = y * width + x, e = i + 8; i < e; i++) {
            to.pixels[i] = base.pixels[i] === was.ink ? now.ink : now.paper;
          }
        }
      }
    }
  }
  // The cell a pixel stands in.
  private static cell(s: ZxScreen, i: number): ZxCell {
    return s.cells[((i / s.width / 8) | 0) * (s.width >> 3) + ((i % s.width) >> 3)]!;
  }
  // The rain by the attributes, as the machine drew weather (the owner, 29 November: "Is the digital rain using
  // actually-valid zx spectrum techniques? … colour drifts by attribute in lines and waves; granular drops at cursor or
  // cell level"; OR-3062): streaks of cells falling down their columns a cell at a time, the head's ink a step down the
  // dark's ladder and BRIGHT off, the cells behind it BRIGHT off, aslant a column every few rows where the wind drives
  // it; and in a storm, sheets of it, a band of cells two deep with BRIGHT off sweeping down the screen on the slant.
  // Never a colour lighter than the cell's own. The pixel drops (rain, below) are the rarer cheat over it.
  static streaks(to: ZxScreen, air: { rain: number; storm: number; wind: number }, t: number) {
    const { width, height } = to, cols = width >> 3, rows = height >> 3;
    const count = Math.round(cols * ZxWeather.streaked * Math.min(1, air.rain)), pace = air.storm > 0.5 ? 2 : 3;
    for (let d = 0; d < count; d++) {
      const h = ZxWeather.hash(d * 7919 + 3), span = rows + ZxWeather.long;
      const head = ((h % span) + Math.floor(t / pace)) % span;
      for (let k = 0; k < ZxWeather.long; k++) {
        const cy = head - k, slant = air.wind > 0 ? Math.floor(cy / 3) : 0, cx = ((h >>> 10) % cols + slant) % cols;
        if (cy >= 0 && cy < rows) { ZxWeather.dimmed(to, cy * cols + cx, k === 0); }
      }
    }
    if (air.storm <= 0) { return; }
    const sweep = (Math.floor(t / 4) % (rows + cols)) - cols;
    for (let cx = 0; cx < cols; cx++) {
      for (const cy of [sweep + (cols - cx) >> 1, (sweep + (cols - cx) >> 1) + 1]) {
        if (cy >= 0 && cy < rows) { ZxWeather.dimmed(to, cy * cols + cx, false); }
      }
    }
  }
  // A cell's BRIGHT put out, and at a streak's head its ink a step down the ladder, its ink pixels redrawn in it.
  private static dimmed(to: ZxScreen, k: number, head: boolean) {
    const c = to.cells[k]!;
    c.bright = false;
    if (!head) { return; }
    const was = c.ink, ink = ZxWeather.ladder[was]!;
    if (ink === was) { return; }
    const cols = to.width >> 3, cx = (k % cols) * 8, cy = ((k / cols) | 0) * 8;
    for (let y = cy; y < cy + 8; y++) {
      for (let i = y * to.width + cx, e = i + 8; i < e; i++) { if (to.pixels[i] === was) { to.pixels[i] = ink; } }
    }
    c.ink = ink;
  }
  private static rain(base: ZxScreen, to: ZxScreen, air: { rain: number; storm: number; wind: number }, t: number) {
    const { width, height } = to, cells = (width >> 3) * (height >> 3), fewer = ZxWeather.fewer(base);
    const count = Math.round(cells * ZxWeather.drops * Math.min(1, air.rain)), long = 4 + Math.round(3 * air.storm);
    const fall = 2 + Math.round(air.storm), slant = air.wind > 0 ? Math.max(3, Math.round(10 - 6 * air.wind)) : 0;
    const span = height + long + 1;
    for (let d = 0; d < count; d++) {
      const h = ZxWeather.hash(d * 2654435761), y0 = h % span, x0 = (h >>> 9) % width, v = fall + ((h >>> 20) & 1);
      const run = y0 + v * t;
      ZxWeather.trail(to, { x0, run, head: (run % span) - 1, long, slant }, fewer);
    }
  }
  // One drop: its trail drawn in its cells' fewer colour (ink where a cell is mostly paper, paper where it is mostly
  // ink), so that it shows on any ground, aslant where the wind drives it; and the pixel over it given the one above
  // that, dragged down after it as it falls.
  private static trail(to: ZxScreen, drop: { x0: number; run: number; head: number; long: number; slant: number },
    fewer: Uint8Array) {
    const { width, height } = to, cols = width >> 3;
    for (let k = 0; k <= drop.long; k++) {
      const y = drop.head - k, x = ZxWeather.column(drop, k, width);
      if (y < 0 || y >= height) { continue; }
      const i = y * width + x, cell = ((y >> 3) * cols) + (x >> 3), c = to.cells[cell]!;
      if (k < drop.long) { to.pixels[i] = fewer[cell] ? c.ink : c.paper; continue; }
      if (y < 1) { continue; }
      const above = (y - 1) * width + ZxWeather.column(drop, k + 1, width);
      const ink = to.pixels[above] === ZxWeather.cell(to, above).ink;
      to.pixels[i] = ink ? c.ink : c.paper;
    }
  }
  // The column of a drop's pixel k above its head: aslant by the wind, a pixel across every slant down.
  private static column(drop: { x0: number; run: number; slant: number }, k: number, width: number): number {
    return drop.slant ? (drop.x0 + Math.floor((drop.run - k) / drop.slant)) % width : drop.x0;
  }
  // Whether each cell's ink is the fewer of its pixels (kept for each painting's screen).
  private static readonly counted = new WeakMap<ZxScreen, Uint8Array>();
  static fewer(base: ZxScreen): Uint8Array {
    let out = ZxWeather.counted.get(base);
    if (out) { return out; }
    const { width } = base, cols = width >> 3;
    out = new Uint8Array(base.cells.length);
    for (let k = 0; k < base.cells.length; k++) {
      const cx = (k % cols) * 8, cy = Math.floor(k / cols) * 8, ink = base.cells[k]!.ink;
      let n = 0;
      for (let y = cy; y < cy + 8; y++) {
        for (let x = cx; x < cx + 8; x++) { n += base.pixels[y * width + x] === ink ? 1 : 0; }
      }
      out[k] = n <= 32 ? 1 : 0;
    }
    ZxWeather.counted.set(base, out);
    return out;
  }
  private static snow(to: ZxScreen, snow: number, t: number) {
    const { width, height } = to, count = Math.round((width >> 3) * (height >> 3) * ZxWeather.flakes * snow);
    for (let f = 0; f < count; f++) {
      const h = ZxWeather.hash(f * 40503 + 17), y = ((h % height) + Math.floor(t / 4)) % height;
      const x = ((((h >>> 8) % width) + Math.round(1.5 * Math.sin((t + (h & 255)) / 18))) % width + width) % width;
      const i = y * width + x, c = ZxWeather.cell(to, i);
      to.pixels[i] = ZxWeather.lightness[c.ink]! >= ZxWeather.lightness[c.paper]! ? c.ink : c.paper;
    }
  }
  // The fog: below its line, each cell's paler colour made the mist's (white, as dark as the night has made the
  // cell), and the darker colour's pixels given it by the threshold, more the lower; a cell under the thinnest of it
  // keeps its colours and only loses some of its darker pixels.
  private static fog(to: ZxScreen, air: { fog: number; dark: number }, t: number) {
    const { width, height } = to, cols = width >> 3, rows = height >> 3, fog = Math.min(1, air.fog);
    const from = Math.floor(height * (1 - 0.5 * fog)), drift = Math.floor(t / 20);
    for (let cy = from >> 3; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const c = to.cells[cy * cols + cx]!, pale = c.ink > c.paper ? 'ink' : 'paper';
        const mid = cy * 8 + 4, thick = 0.85 * fog * Math.max(0, mid - from + 1) / (height - from);
        if (thick > 0.2) {
          const mist = ZxWeather.down(7, ZxWeather.inked(ZxWeather.step(air.dark, cx, cy, { cols, rows })));
          ZxWeather.paled(to, { cx, cy, mist, pale });
        }
        ZxWeather.misted(to, { cx, cy, from, drift, fog });
      }
    }
  }
  // How many times a step of the dark ladders a cell's ink.
  static inked(step: number): number { return step >= 5 ? 3 : step >= 4 ? 2 : step >= 3 ? 1 : 0; }
  // A cell's paler colour made the mist's, its pixels kept as they were (the paler's pixels now the mist).
  private static paled(to: ZxScreen, at: { cx: number; cy: number; mist: number; pale: 'ink' | 'paper' }) {
    const { width } = to, c = to.cells[at.cy * (width >> 3) + at.cx]!, was = c[at.pale];
    if (was >= at.mist) { return; }
    for (let y = at.cy * 8; y < at.cy * 8 + 8; y++) {
      for (let i = y * width + at.cx * 8, e = i + 8; i < e; i++) {
        if (to.pixels[i] === was) { to.pixels[i] = at.mist; }
      }
    }
    c[at.pale] = at.mist;
  }
  // A cell's darker pixels given its paler colour, by the threshold, more the lower (and drifting slowly along).
  private static misted(to: ZxScreen, at: { cx: number; cy: number; from: number; drift: number; fog: number }) {
    const { width, height } = to, c = to.cells[at.cy * (width >> 3) + at.cx]!;
    const pale = Math.max(c.ink, c.paper), dark = Math.min(c.ink, c.paper);
    for (let y = Math.max(at.from, at.cy * 8); y < at.cy * 8 + 8; y++) {
      const thick = 0.85 * at.fog * (y - at.from + 1) / (height - at.from);
      for (let x = at.cx * 8; x < at.cx * 8 + 8; x++) {
        const i = y * width + x;
        const over = thick > ZxWeather.bayer[((y & 3) << 2) | ((x + at.drift) & 3)]!;
        if (over && to.pixels[i] === dark) { to.pixels[i] = pale; }
      }
    }
  }
  // A whole number's hash, 32 bits (a drop's place and pace, a cell's own share of the dark): the same each time.
  static hash(n: number): number {
    let h = (n ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
}
