import { SolidDays } from './solid-days';
import type { SolidPlace, V } from './solid-types';

type Three = [number, number, number];

// The light that comes about corners, worked out once for a place where nothing moves, as the site is built: for each
// small box of its air how open it is to the sky, and from which side; how much of the lamp's light comes back to it
// from whatever that falls on; and how much of that reaches it straight.
export class SoftLight {
  // How large the boxes are that the light is kept for, in squares; those that the solids are known by are half so.
  private static readonly usual = 0.25;
  static each({ each = SoftLight.usual }: Pick<SolidPlace, 'each'>): number { return each; }
  private readonly each: number;
  private readonly fine: number;
  private static readonly ways = 42;
  // How much of the sky's light comes back from whatever it falls on, in a village, where houses stand close.
  private static readonly back = 0.14;
  private readonly solid: Uint8Array;
  private readonly many: Three;
  private readonly size: Three;
  private readonly lit: Float32Array;
  private readonly within: Uint8Array;
  constructor(private readonly place: SolidPlace) {
    this.each = SoftLight.each(place); this.fine = this.each / 2;
    [this.many, this.size] = [SoftLight.size(place, this.fine), SoftLight.size(place)];
    const [a, b, c] = this.many, whole = this.size[0] * this.size[1] * this.size[2];
    [this.solid, this.lit, this.within] = [new Uint8Array(a * b * c), new Float32Array(whole), new Uint8Array(whole)];
    this.filled();
  }
  static size({ lo, hi, each: own }: Pick<SolidPlace, 'lo' | 'hi' | 'each'>, each = own ?? SoftLight.usual): Three {
    return [0, 1, 2].map(i => Math.round((hi[i]! - lo[i]!) / each)) as Three;
  }
  private filled(): void {
    const { place: { solids: { bodies }, lo }, many, solid, fine } = this;
    for (const body of bodies) {
      const { lo: low, hi: high } = body;
      const from = lo.map((v, i) => Math.max(0, Math.floor((low[i]! - v) / fine))) as Three;
      const to = lo.map((v, i) => Math.min(many[i]! - 1, Math.floor((high[i]! - v) / fine))) as Three;
      const [wide, deep] = [to[0] - from[0] + 1, to[1] - from[1] + 1];
      for (let n = 0; n < wide * deep * (to[2] - from[2] + 1); n++) {
        const [x, y, z] = [from[0] + n % wide, from[1] + Math.floor(n / wide) % deep,
          from[2] + Math.floor(n / wide / deep)];
        if (body.has(lo[0] + (x + 0.5) * fine, lo[1] + (y + 0.5) * fine, lo[2] + (z + 0.5) * fine)) {
          solid[x + many[0] * (y + many[1] * z)] = 1;
        }
      }
    }
  }
  // 1 in a solid, 0 in the air, and 2 out of the place.
  private at(x: number, y: number, z: number): number {
    const { many, place: { lo }, solid, fine } = this;
    const [i, j, k] = [Math.floor((x - lo[0]) / fine), Math.floor((y - lo[1]) / fine), Math.floor((z - lo[2]) / fine)];
    return i < 0 || j < 0 || k < 0 || i >= many[0] || j >= many[1] || k >= many[2] ? 2
      : solid[i + many[0] * (j + many[1] * k)]!;
  }
  // By day, nearly nothing of it is lost on the way, and a part of it comes back.
  private sunned([x, y, z]: V): number {
    const [a, b, c] = SolidDays.at(this.place, x).lamp, { fine } = this;
    for (let far = fine * 1.5; ; far += fine * 0.9) {
      const met = this.at(x + a * far, y + b * far, z + c * far);
      if (met) { return met === 1 ? 0 : 0.25; }
    }
  }
  private straight([x, y, z]: V): number {
    if (this.place.day) { return this.sunned([x, y, z]); }
    const [a, b, c] = this.place.lamp, far = Math.hypot(a - x, b - y, c - z), many = Math.ceil(far / 0.12);
    for (let i = 1; i < many; i++) {
      const t = i / many;
      if (this.at(x + (a - x) * t, y + (b - y) * t, z + (c - z) * t) === 1) { return 0; }
    }
    return 1 / (0.35 + far * far);
  }
  private cell(x: number, y: number, z: number): number {
    const { size: [w, h, d], place: { lo }, each } = this;
    const [i, j, k] = [Math.floor((x - lo[0]) / each), Math.floor((y - lo[1]) / each), Math.floor((z - lo[2]) / each)];
    return i < 0 || j < 0 || k < 0 || i >= w || j >= h || k >= d ? -1 : i + w * (j + h * k);
  }
  private middle(c: number): V {
    const { size: [w, h], place: { lo }, each } = this;
    return [lo[0] + (c % w + 0.5) * each, lo[1] + (Math.floor(c / w) % h + 0.5) * each,
      lo[2] + (Math.floor(c / w / h) + 0.5) * each];
  }
  // How open to the sky, and its three ways; and what comes back of the lamp's light.
  private seen(at: V, ways: readonly V[]): number[] {
    const sum: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    for (const [a, b, c] of ways) {
      const met = this.met(at, [a, b, c]);
      if (met >= 0) { sum[4] += met; sum[0] += this.place.rooms ? SoftLight.back : 0; continue; }
      // The sky is brightest to the south-west, over the water, and there is next to none from below.
      const sky = c > 0 ? 0.55 + 0.45 * c + 0.35 * Math.max(0, b * 0.8 - a * 0.6) : 0.12 * Math.max(0, b);
      sum[0] += sky; sum[1] += a * sky; sum[2] += b * sky; sum[3] += c * sky;
    }
    return sum.map(n => n / ways.length);
  }
  // The lamp's light where a line first meets a solid; less than nothing where it goes out of the place.
  private met([x, y, z]: V, [a, b, c]: V): number {
    for (let s = 0, far = 0, by = this.each * 4; s < 44; s++) {
      far += (s < 8 ? 0.14 : 0.24) * by;
      const at = this.at(x + a * far, y + b * far, z + c * far);
      if (at === 2) { return -1; }
      if (at) {
        const back = far - this.each, q = this.cell(x + a * back, y + b * back, z + c * back);
        return q < 0 ? 0 : this.lit[q]!;
      }
    }
    return -1;
  }
  // All of it in bytes: the sky's four of each box, then the lamp's two.
  bytes(): Uint8Array {
    const { size: [w, h, d], within, lit } = this, whole = w * h * d, raw = new Float32Array(whole * 6);
    const ways = Array.from({ length: SoftLight.ways }, (_, i): V => {
      const z = 1 - 2 * (i + 0.5) / SoftLight.ways, r = Math.sqrt(1 - z * z);
      return [r * Math.cos(i * 2.39996), r * Math.sin(i * 2.39996), z];
    });
    for (let c = 0; c < whole; c++) {
      const at = this.middle(c);
      within[c] = this.at(...at) === 1 ? 1 : 0;
      lit[c] = within[c] ? 0 : this.straight(at);
    }
    for (let c = 0; c < whole; c++) {
      if (!within[c]) { raw.set(this.seen(this.middle(c), ways).concat(lit[c]!), c * 6); }
    }
    this.indoors(raw);
    for (let pass = 0; pass < 2; pass++) { this.leaks(raw); }
    return SoftLight.packed(raw, whole);
  }
  // Twice over, for what is thicker than a box; each of those filled is air to the next.
  private leaks(raw: Float32Array): void {
    const { within } = this, filled: number[] = [];
    for (const [c, solid] of within.entries()) {
      if (!solid || !this.about(c).length) { continue; }
      raw.set(this.beside(raw, c), c * 6);
      filled.push(c);
    }
    for (const c of filled) { within[c] = 0; }
  }
  // In a house there is the day at its panes, which these boxes are too large to let in; and the fire on its hearth.
  private indoors(raw: Float32Array): void {
    const { place: { rooms = [] }, within } = this;
    for (const [c, solid] of within.entries()) {
      const at = this.middle(c), [x, y, z] = at, room = !solid && rooms.find(r => z < r.high && z > 0
        && x > r.at[0] && y > r.at[1] && x < r.at[0] + r.at[2] && y < r.at[1] + r.at[3]);
      if (!room) { continue; }
      raw[c * 6] = Math.max(raw[c * 6]!, 0.2);
      const { hearth } = room, far = hearth ? (x - hearth[0]) ** 2 + (y - hearth[1]) ** 2 + (z - hearth[2]) ** 2
        : Infinity;
      raw[c * 6 + 4] = Math.min(0.8, raw[c * 6 + 4]! + 0.05 + 1.4 / (1.5 + far));
    }
  }
  private static packed(raw: Float32Array, whole: number): Uint8Array {
    const out = new Uint8ClampedArray(whole * 6);
    for (let c = 0; c < whole; c++) {
      const at = c * 6, from = whole * 4 + c * 2;
      for (let i = 0; i < 3; i++) { out[c * 4 + i] = raw[at + 1 + i]! * 254 + 128; }
      out[c * 4 + 3] = raw[at]! * 340;
      out[from] = Math.sqrt(raw[at + 4]!) * 255;
      out[from + 1] = Math.sqrt(raw[at + 5]!) * 255;
    }
    return new Uint8Array(out.buffer);
  }
  // What is within a solid has the light of the air by it, so that none of its dark leaks out.
  private beside(raw: Float32Array, c: number): number[] {
    const sum = [0, 0, 0, 0, 0, 0], about = this.about(c);
    for (const by of about) { for (let i = 0; i < 6; i++) { sum[i]! += raw[by * 6 + i]!; } }
    return sum.map(n => n / Math.max(1, about.length));
  }
  private about(c: number): number[] {
    const { size: [w, h], within } = this;
    return [1, -1, w, -w, w * h, -w * h].map(by => c + by).filter(q => within[q] === 0);
  }
}
