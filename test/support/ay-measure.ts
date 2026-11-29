// Measures of a rendered piece of the Spectrum's sound (the census's, test/features/interface/spectrum-audio.pin, and
// the listening sheets', scripts/spectrum-audio.ts), each held to a bound of AySafety's:
// - peak: the largest sample, of either sign;
// - loudest: the loudest second's RMS (windows of a second, a quarter apart); rms: the whole piece's;
// - ultra: the share of the energy above 12 kHz (two high-pass sections at 12 kHz, Butterworth's fourth order);
// - jump: the largest move of a sample from the last;
// - flutter: the most swells of 6 dB or more in any second (the level over 25 ms windows, 5 ms apart, in dB above
//   -60 dBFS, each rise of 6 dB from the last trough counted once, until it falls 6 dB from its crest): a deep
//   tremolo or an arpeggio's throb (a note begun over others is a shallower rise);
// - swell: the most the level (RMS over 300 ms, 50 ms apart) rises in 300 ms;
// - low and high: the share of the energy under 150 Hz and over 3 kHz (two sections each, Butterworth's fourth
//   order), for the balance between the bass and the high voices (not bounds: the revisions' measures);
// - harsh: the share of the energy above 4 kHz (the owner, 29 November: "a bit harsh and painful");
// - onset: the steepest rise of the level (RMS over 10 ms windows) from one window to the next: how sudden a note's
//   attack is.
export interface Measured { peak: number; loudest: number; rms: number; ultra: number; jump: number; flutter: number;
  swell: number; low: number; high: number; harsh: number; onset: number }
export class AyMeasure {
  // balance: the shares under 150 Hz and over 3 kHz too (the revisions' measures; the census needs only the bounds).
  static of(s: Float32Array, rate: number, balance = true): Measured {
    let peak = 0, jump = 0, energy = 0;
    for (let i = 0; i < s.length; i++) {
      const v = s[i]!;
      peak = Math.max(peak, Math.abs(v)); energy += v * v;
      if (i) { jump = Math.max(jump, Math.abs(v - s[i - 1]!)); }
    }
    const share = (f: Float32Array) => energy > 0 ? AyMeasure.energy(f) / energy : 0;
    return { peak, jump, rms: Math.sqrt(energy / Math.max(1, s.length)), loudest: AyMeasure.loudest(s, rate),
      ultra: share(AyMeasure.filtered(s, rate, 12000, 'high')), flutter: AyMeasure.flutter(s, rate),
      swell: AyMeasure.swell(s, rate), low: balance ? share(AyMeasure.filtered(s, rate, 150, 'low')) : 0,
      high: balance ? share(AyMeasure.filtered(s, rate, 3000, 'high')) : 0,
      harsh: share(AyMeasure.filtered(s, rate, 4000, 'high')), onset: AyMeasure.onset(s, rate) };
  }
  static energy(s: Float32Array): number { let e = 0; for (const v of s) { e += v * v; } return e; }
  // RMS over windows of a length (seconds), a hop apart.
  static levels(s: Float32Array, rate: number, at: { window: number; hop: number }): number[] {
    const w = Math.max(1, Math.round(at.window * rate)), hop = Math.max(1, Math.round(at.hop * rate));
    const out: number[] = [];
    const sums = AyMeasure.sums(s);
    for (let i = 0; i + w <= s.length; i += hop) { out.push(Math.sqrt(Math.max(0, sums[i + w]! - sums[i]!) / w)); }
    return out;
  }
  // The running sums of the squares (one pass, so that every window's energy is a subtraction), kept for the last
  // piece.
  private static last?: { s: Float32Array; sums: Float64Array };
  static sums(s: Float32Array): Float64Array {
    if (AyMeasure.last?.s === s) { return AyMeasure.last.sums; }
    const sums = new Float64Array(s.length + 1);
    for (let i = 0; i < s.length; i++) { sums[i + 1] = sums[i]! + s[i]! * s[i]!; }
    AyMeasure.last = { s, sums };
    return sums;
  }
  static loudest(s: Float32Array, rate: number): number {
    return Math.max(0, ...AyMeasure.levels(s, rate, { window: 1, hop: 0.25 }));
  }
  static onset(s: Float32Array, rate: number): number {
    const l = AyMeasure.levels(s, rate, { window: 0.01, hop: 0.01 });
    let most = 0;
    for (let i = 1; i < l.length; i++) { most = Math.max(most, l[i]! - l[i - 1]!); }
    return most;
  }
  static swell(s: Float32Array, rate: number): number {
    const l = AyMeasure.levels(s, rate, { window: 0.3, hop: 0.05 });
    let most = 0;
    for (let i = 0; i + 6 < l.length; i++) { most = Math.max(most, l[i + 6]! - l[i]!); }
    return most;
  }
  static readonly deep = 6;
  static flutter(s: Float32Array, rate: number): number {
    const db = AyMeasure.levels(s, rate, { window: 0.025, hop: 0.005 })
      .map(v => Math.max(-60, 20 * Math.log10(v + 1e-9)));
    const swells: number[] = [];
    let trough = db[0] ?? -60, crest = -Infinity, rising = false;
    db.forEach((v, i) => {
      if (!rising) {
        trough = Math.min(trough, v);
        if (v >= trough + AyMeasure.deep) { swells.push(i); rising = true; crest = v; }
      } else {
        crest = Math.max(crest, v);
        if (v <= crest - AyMeasure.deep) { rising = false; trough = v; }
      }
    });
    // The most in any second (200 of the 5 ms hops).
    let most = 0;
    for (let a = 0, b = 0; b < swells.length; b++) {
      while (swells[b]! - swells[a]! >= 200) { a++; }
      most = Math.max(most, b - a + 1);
    }
    return most;
  }
  // Two biquad sections of Butterworth's fourth order, low- or high-pass at a frequency.
  static filtered(s: Float32Array, rate: number, f: number, kind: 'low' | 'high'): Float32Array {
    let x = s;
    for (const q of [0.5412, 1.3066]) { x = AyMeasure.biquad(x, rate, { f, q, kind }); }
    return x;
  }
  static biquad(s: Float32Array, rate: number, at: { f: number; q: number; kind: 'low' | 'high' }): Float32Array {
    const w = (2 * Math.PI * Math.min(at.f, rate * 0.49)) / rate, alpha = Math.sin(w) / (2 * at.q), c = Math.cos(w);
    const a0 = 1 + alpha, a1 = -2 * c / a0, a2 = (1 - alpha) / a0;
    const b0 = (at.kind === 'low' ? (1 - c) / 2 : (1 + c) / 2) / a0, b1 = (at.kind === 'low' ? 1 - c : -(1 + c)) / a0;
    const out = new Float32Array(s.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < s.length; i++) {
      const x0 = s[i]!, y0 = b0 * x0 + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      out[i] = y0; x2 = x1; x1 = x0; y2 = y1; y1 = y0;
    }
    return out;
  }
  static db(v: number): number { return 20 * Math.log10(Math.max(1e-9, v)); }
}
