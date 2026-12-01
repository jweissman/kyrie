import type { AirLevels } from '../../../src/presentation/atmosphere';
import { ZxFilter, type ZxScreen } from './zx-filter';
import { ZxWeather } from './zx-weather';

// The weather and the night on a painting that keeps its own colours (ZxScreen.tone: the dress's first exception,
// 24-bit for the paintings and the weather alone), and the night's gradient by the second (8-bit, sparingly, for a
// smooth change alone). The owner, 1 December: "these gradual color dissolves aren't working ... everything goes to
// blue
// because it's night ... if we cheated slightly and had 8-bit color sparing just for smooth color interpolation it
// could be interesting"; and of the rain, "slower drops that actually drag the colours; noisy rain doesn't help".
// - The night: each cell's two colours carried toward moonlight as the dark comes, continuously (no whole steps), from
//   the screen's sides inward as before (ZxWeather.step's rank, now a share): their light let down, their hue kept in
//   part and drawn toward a cool grey-blue, so that night is moody and the painting still reads; the way from day to
//   night interpolated in 8-bit steps (its share of the night held to 256 levels), which is all the second exception
//   allows. (A sheet tried the colours on the way held to an 8-bit palette, RGB332, instead: its two bits of blue left
//   every dark colour olive, the opposite of moonlight; the steps of the change are what is 8-bit now.)
// - The rain: few drops, slow and heavy, each a short streak that drags the colours above it down (the pixels over its
//   head carried down its length, a little lighter at the head), never a speck of noise; aslant by the wind.
// - Fog and snow as the palette's (ZxWeather), on the cells' own colours: the fog's mist a pale grey let down by the
//   night.
export class ZxTone {
  // Drops a cell at the fullest rain, and a storm's more; how far a drop falls a tick (pixels).
  static readonly drops = 0.16;
  static readonly stormy = 0.12;
  // The moon's colour a pixel's light is drawn toward, as shares of its light (cool, a little blue), and how much of
  // its own hue a colour keeps at the full night.
  static readonly moon = [0.55, 0.68, 1.0] as const;
  static readonly kept = 0.45;
  // What is left of a colour's light at the full night (before pitch dark), and in pitch dark.
  static readonly night = 0.4;
  static readonly pitch = 0.08;
  // The screen with the air drawn on it, as RGBA.
  static paint(base: ZxScreen, air: AirLevels, t: number, to: { out: Uint8ClampedArray<ArrayBuffer>; work?: ZxScreen }):
    ZxScreen {
    const dry = { ...air, rain: 0, dark: 0 }, out = to.out;
    const drawn = ZxWeather.draw(base, dry, t, to.work);
    drawn.tone = ZxTone.toned(base, air.dark, drawn.tone);
    if (air.fog > 0) { ZxTone.misted(drawn, Math.min(1, air.fog)); }
    ZxFilter.rgba(drawn, out);
    if (air.rain > 0) { ZxTone.drag(out, base, { rain: air.rain, storm: air.storm, wind: air.wind }, t); }
    return drawn;
  }
  // Each cell's colours at the dark (0 to 5), into out where given.
  static toned(base: ZxScreen, dark: number, out?: Uint8Array): Uint8Array {
    const from = base.tone!, to = out && out.length === from.length ? out : new Uint8Array(from.length);
    const cols = base.width >> 3, rows = base.height >> 3;
    for (let cy = 0, k = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++, k++) {
        const f = ZxTone.share(dark, cx, cy, { cols, rows });
        for (let side = 0; side < 2; side++) { ZxTone.moonlit(from, to, k * 6 + side * 3, f); }
      }
    }
    return to;
  }
  // A cell's share of the night (0 to 1, past it pitch dark), continuous from no dark: by how far in it stands.
  static share(dark: number, cx: number, cy: number, grid: { cols: number; rows: number }): number {
    if (dark <= 0) { return 0; }
    const side = Math.min(cx, grid.cols - 1 - cx, cy, grid.rows - 1 - cy);
    const edge = Math.min(1, side / Math.max(1, Math.min(grid.cols, grid.rows) / 2));
    const own = (ZxWeather.hash(cx * 131 + cy * 7919) % 1000) / 1000;
    const rank = 0.75 * edge + 0.25 * own;
    // Nothing at no dark; the sides a third faster than the dark, the middle a third slower.
    return Math.max(0, Math.min(dark >= 5 ? 1.25 : 1, dark / 4 * (1.3 - 0.6 * rank)));
  }
  // One colour at a share of the night, the share in 8-bit steps.
  static moonlit(from: Uint8Array, to: Uint8Array, at: number, share: number) {
    const r = from[at]!, g = from[at + 1]!, b = from[at + 2]!, f = ZxTone.stepped(share);
    if (f <= 0) { to[at] = r; to[at + 1] = g; to[at + 2] = b; return; }
    const light = 0.3 * r + 0.59 * g + 0.11 * b, mix = Math.min(1, f) * (1 - ZxTone.kept);
    const left = f > 1 ? ZxTone.night + (ZxTone.pitch - ZxTone.night) * Math.min(1, (f - 1) * 4)
      : 1 - (1 - ZxTone.night) * f;
    const rgb = [r, g, b].map((c, i) => (c * (1 - mix) + light * ZxTone.moon[i]! * mix) * left);
    to[at] = Math.round(rgb[0]!); to[at + 1] = Math.round(rgb[1]!); to[at + 2] = Math.round(rgb[2]!);
  }
  // A share of the change (0 to its most) held to 8-bit steps: 256 levels over the way from day to full night.
  static stepped(share: number): number { return Math.round(share * 255) / 255; }
  // The fog on the cells' own colours: below its line each cell's two drawn toward a pale grey, more the lower, as
  // light as the night leaves its colours (the brighter of them).
  static misted(s: ZxScreen, fog: number) {
    const cols = s.width >> 3, rows = s.height >> 3, from = Math.floor(rows * (1 - 0.5 * fog)), tone = s.tone!;
    for (let cy = from; cy < rows; cy++) {
      const thick = 0.6 * fog * (cy - from + 1) / Math.max(1, rows - from);
      for (let k = cy * cols; k < (cy + 1) * cols; k++) {
        const most = Math.max(...Array.from(tone.subarray(k * 6, k * 6 + 6))), pale = Math.max(96, most);
        for (let c = 0; c < 6; c++) {
          tone[k * 6 + c] = Math.round(tone[k * 6 + c]! * (1 - thick) + pale * 0.86 * thick);
        }
      }
    }
  }
  // The rain's drops, dragging the colours above them down (read from the screen as it was before them).
  private static copy = new Uint8ClampedArray(0);
  static drag(out: Uint8ClampedArray, base: ZxScreen, air: { rain: number; storm: number; wind: number }, t: number) {
    const { width, height } = base, cells = (width >> 3) * (height >> 3);
    if (ZxTone.copy.length !== out.length) { ZxTone.copy = new Uint8ClampedArray(out.length); }
    const src = ZxTone.copy;
    src.set(out);
    const count = Math.round(cells * (ZxTone.drops + ZxTone.stormy * air.storm) * Math.min(1, air.rain));
    const long = 9 + Math.round(5 * air.storm), slant = air.wind > 0 ? Math.max(4, Math.round(12 - 6 * air.wind)) : 0;
    const span = height + long + 8;
    for (let d = 0; d < count; d++) {
      const h = ZxWeather.hash(d * 2654435761 + 7), x0 = (h >>> 9) % width;
      const v = 1 + ((h >>> 20) & 1) * (air.storm > 0.5 ? 1 : 0);
      // Slow: a pixel a tick, or two in a storm's heavier drops; each drop begun at its own place in its fall.
      const run = (h % span) + Math.floor(v * t / 2), head = (run % span) - 1;
      for (let k = 0; k <= long; k++) {
        const y = head - k, x = slant ? (x0 + Math.floor((run - k) / slant)) % width : x0;
        if (y < 0 || y >= height) { continue; }
        const sy = Math.max(0, y - Math.round(k * 0.75) - 3), i = (y * width + x) * 4, j = (sy * width + x) * 4;
        // Lighter at the head, the colour dragged down its length, fading into what is there by its tail.
        const w = 1 - k / (long + 1), light = k < 2 ? 34 : 10;
        for (let c = 0; c < 3; c++) { out[i + c] = src[j + c]! * w + src[i + c]! * (1 - w) + light * w; }
      }
    }
  }
}
