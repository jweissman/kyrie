import type { V } from './city-mesh';

// The light of one hour: where the sun or the moon is, by its way round from east and its height, in parts of a turn;
// what each light is; how far lamps and windows are lit; and the haze, and how soon it closes.
export interface Hour { turn: number; up: number; sun: V; sky: V; haze: V; lamps: number; windows: number; thick: number;
  bright: number }

// The hours of a day that a city may be seen at, and whatever lies between two of them.
export class CityHour {
  static readonly all: readonly (readonly [at: number, Hour])[] = [
    [5, { turn: 0.52, up: 0.11, sun: [0.16, 0.22, 0.4], sky: [0.07, 0.1, 0.2], haze: [0.05, 0.07, 0.13], lamps: 0.8, windows: 0.12, thick: 1.1, bright: 1.5 }],
    [7, { turn: 0.97, up: 0.04, sun: [3.2, 1.7, 0.9], sky: [0.3, 0.36, 0.52], haze: [0.66, 0.5, 0.46], lamps: 0.35, windows: 0.18, thick: 1.5, bright: 0.95 }],
    [12, { turn: 0.66, up: 0.14, sun: [3.3, 2.95, 2.45], sky: [0.42, 0.54, 0.74], haze: [0.6, 0.7, 0.8], lamps: 0, windows: 0, thick: 0.8, bright: 0.72 }],
    [16.5, { turn: 0.44, up: 0.065, sun: [3.9, 2.35, 1.15], sky: [0.34, 0.42, 0.62], haze: [0.5, 0.45, 0.45], lamps: 0.12, windows: 0.1, thick: 0.7, bright: 0.88 }],
    [18, { turn: 0.455, up: 0.034, sun: [3.3, 1.5, 0.66], sky: [0.2, 0.25, 0.44], haze: [0.27, 0.22, 0.27], lamps: 0.8, windows: 0.42, thick: 0.8, bright: 1.14 }],
    [20, { turn: 0.6, up: 0.1, sun: [0.3, 0.4, 0.66], sky: [0.085, 0.12, 0.235], haze: [0.06, 0.085, 0.16], lamps: 1, windows: 0.5, thick: 1, bright: 1.45 }],
    [24, { turn: 0.65, up: 0.13, sun: [0.3, 0.41, 0.7], sky: [0.07, 0.1, 0.2], haze: [0.05, 0.07, 0.13], lamps: 1, windows: 0.2, thick: 1, bright: 1.5 }],
  ];
  static at(hour: number): Hour {
    const h = ((hour - 5) % 24 + 24) % 24 + 5, all = [...this.all, [29, this.all[0]![1]] as const];
    const i = Math.max(1, all.findIndex(([at]) => at >= h)), [from, a] = all[i - 1]!, [to, b] = all[i]!, part = (h - from) / (to - from);
    const mix = (x: number, y: number): number => x + (y - x) * part, three = (x: V, y: V): V => [0, 1, 2].map(k => mix(x[k]!, y[k]!)) as unknown as V;
    return { turn: mix(a.turn, b.turn), up: mix(a.up, b.up), sun: three(a.sun, b.sun), sky: three(a.sky, b.sky), haze: three(a.haze, b.haze),
      lamps: mix(a.lamps, b.lamps), windows: mix(a.windows, b.windows), thick: mix(a.thick, b.thick), bright: mix(a.bright, b.bright) };
  }
  // The way toward the sun, in the city's own squares: east, south and up. turn 0 is the east, and a quarter the south.
  static toward({ turn, up }: Hour): V {
    const [t, u] = [turn * 2 * Math.PI, up * 2 * Math.PI];
    return [Math.cos(t) * Math.cos(u), Math.sin(t) * Math.cos(u), Math.sin(u)];
  }
}
