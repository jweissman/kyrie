import type { AirLevels, Light, Sky } from '../../../src/presentation/atmosphere';
import type { ZxScreen } from './zx-filter';
import { ZxWeather } from './zx-weather';

// The Spectrum's cuts and sweeps (the owner, 29 November: "We should experiment with some rather intense visual
// effects and motion design for the zx … slow color sweeps, dramatic cuts/fades with light and day and so on";
// OR-3058): a change the engine's hint carries (Frame.atmosphere from one screen to the next: the sky gone under the
// ground or come out of it, a roof gone through, the light turned), drawn once on the place's painting the machine's
// way, by whole cells and whole steps of the attributes (ZxWeather's darkness ladder), never an alpha, a flash or a
// strobe:
// - under: a hard cut to black, held a beat, then the painting opened from its middle outward;
// - up: out from under the ground, the painting faded up from black a whole step at a time into the light;
// - door: through a door (under a roof, or out from one), a wipe from the left, a column of cells at a time;
// - dawn: the light come, swept in from the east (the screen's right), a ragged band of cells stepping up the ladder
//   a step at a time, the night left standing ahead of it;
// - dusk, night: the dark drawn down from the top of the screen the same way, over the light still standing under it.
// Each once, slow where it is the light and quick where it is a place; none under reduced motion, and none where
// Options' Motion says so (cuts alone, or none). The words and rows stand still over it: only the painting moves.
export type ZxTransitKind = 'under' | 'up' | 'door' | 'dawn' | 'dusk' | 'night';
export type ZxMotion = 'swept' | 'cut' | 'none';
export interface ZxMoment { sky: Sky; light: Light; where?: string; levels: AirLevels }
export interface ZxTransit { kind: ZxTransitKind; from: AirLevels; to: AirLevels; began: number }
export class ZxTransits {
  // How long each plays (milliseconds).
  static readonly ms: Readonly<Record<ZxTransitKind, number>> = { under: 1400, up: 2600, door: 640, dawn: 4200,
    dusk: 4200, night: 4200 };
  // The cuts, which play under Motion's cut as well; the sweeps only under swept.
  static readonly cuts = new Set<ZxTransitKind>(['under', 'door']);
  private static last?: ZxMoment;
  // The change from the moment last drawn to this one, if it is one drawn; the moment kept.
  static seen(now: ZxMoment, motion: ZxMotion, at: number): ZxTransit | undefined {
    const was = ZxTransits.last;
    ZxTransits.last = now;
    const kind = was ? ZxTransits.kind(was, now) : undefined;
    if (!kind || motion === 'none' || (motion === 'cut' && !ZxTransits.cuts.has(kind))) { return undefined; }
    return { kind, from: was!.levels, to: now.levels, began: at };
  }
  static kind(was: Pick<ZxMoment, 'sky' | 'light'>, now: Pick<ZxMoment, 'sky' | 'light'>): ZxTransitKind | undefined {
    if (was.sky !== 'under' && now.sky === 'under') { return 'under'; }
    if (was.sky === 'under' && now.sky !== 'under') { return 'up'; }
    if (was.sky !== now.sky) { return 'door'; }
    if (now.sky !== 'open' || was.light === now.light) { return undefined; }
    const order: Light[] = ['day', 'dusk', 'night', 'pitch'], a = order.indexOf(was.light), b = order.indexOf(now.light);
    return b < a ? 'dawn' : now.light === 'dusk' ? 'dusk' : 'night';
  }
  // How far through it is at a time (0 to 1).
  static part(t: ZxTransit, now: number): number {
    return Math.max(0, Math.min(1, (now - t.began) / ZxTransits.ms[t.kind]));
  }
  // Whether it darkens (the levels held where they were until its front has passed).
  static darkens(t: ZxTransit): boolean { return t.kind === 'dusk' || t.kind === 'night'; }
  // A cell put out whole: black ink on black paper (past the dark's last step, which leaves a blue ink).
  static readonly black = ZxWeather.most + 1;
  // The steps of the dark it adds to a cell, at a part of the way through (cols and rows: the screen's cells).
  static extra(t: ZxTransit, p: number, at: { cx: number; cy: number; cols: number; rows: number }): number {
    const { cx, cy, cols, rows } = at, gap = Math.abs(t.to.dark - t.from.dark);
    switch (t.kind) {
      case 'under': {
        if (p < 0.3) { return ZxTransits.black; }
        const dx = (cx + 0.5) / cols - 0.5, dy = (cy + 0.5) / rows - 0.5, far = Math.hypot(dx, dy) / Math.SQRT1_2;
        return far <= (p - 0.3) / 0.7 ? 0 : ZxTransits.black;
      }
      case 'up': return p < 0.15 ? ZxTransits.black : Math.round(ZxWeather.most * (1 - p) / 0.85);
      case 'door': return cx < Math.floor(p * (cols + 1)) ? 0 : ZxTransits.black;
      case 'dawn': {
        const along = (cols - 1 - cx) / cols;
        return Math.round(Math.max(1, gap) * (1 - ZxTransits.reached(p, along, cx * 131 + cy)));
      }
      default: return Math.round(Math.max(1, gap) * ZxTransits.reached(p, cy / rows, cx * 131 + cy));
    }
  }
  // How far a sweep's front has passed a cell (0 not yet, 1 wholly), at a part of the way through: the cell's place
  // along the sweep (0 where it begins, 1 where it ends), a little of its own so that the front comes ragged, cell
  // by cell, as the night's dark does (ZxWeather.step), and the front a band a fifth of the screen deep, stepping
  // each cell down the ladder a step at a time as it passes.
  static readonly band = 0.2;
  static reached(p: number, along: number, seed: number): number {
    const own = ((ZxWeather.hash(seed) % 1000) / 1000 - 0.5) * 0.08, front = p * (1 + ZxTransits.band);
    return Math.max(0, Math.min(1, (front - along - own) / ZxTransits.band));
  }
  // A screen with each cell stepped further down the dark by the transit (in place).
  // before: the painting as the old moment coloured it (ZxColour's table then), where the change darkens: the cells its
  // front has not reached drawn so, so that dusk's warmth is drawn down with its dark, not laid on at once.
  static apply(screen: ZxScreen, t: ZxTransit, p: number, before?: ZxScreen): ZxScreen {
    const { width, height } = screen, cols = width >> 3, rows = height >> 3, cell = { ink: 0, paper: 0, bright: false };
    for (let cy = 0, k = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++, k++) {
        if (before && ZxTransits.darkens(t) && !ZxTransits.reached(p, cy / rows, cx * 131 + cy)) {
          ZxTransits.copy(screen, before, k);
          continue;
        }
        const step = ZxTransits.extra(t, p, { cx, cy, cols, rows });
        if (!step) { continue; }
        const was = screen.cells[k]!;
        const now = step > ZxWeather.most ? Object.assign(cell, { ink: 0, paper: 0, bright: false })
          : ZxWeather.stepped(was, step, cell);
        for (let y = cy * 8, end = y + 8; y < end; y++) {
          for (let x = cx * 8, i = y * width + x, e = i + 8; i < e; i++) {
            screen.pixels[i] = screen.pixels[i] === was.ink ? now.ink : now.paper;
          }
        }
        was.ink = now.ink; was.paper = now.paper; was.bright = now.bright;
      }
    }
    return screen;
  }
  // A cell of one screen drawn as another's (its attributes and its pixels).
  static copy(to: ZxScreen, from: ZxScreen, k: number) {
    const cols = to.width >> 3, cx = k % cols, cy = (k / cols) | 0, c = from.cells[k]!, o = to.cells[k]!;
    o.ink = c.ink; o.paper = c.paper; o.bright = c.bright;
    for (let y = cy * 8, end = y + 8; y < end; y++) {
      for (let i = y * to.width + cx * 8, e = i + 8; i < e; i++) { to.pixels[i] = from.pixels[i]!; }
    }
  }
  // Forgotten (a spec's, between screens of its own).
  static reset() { ZxTransits.last = undefined; }
}
