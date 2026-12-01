// A touch of verb and haze on the music (the owner, 30 November, night: "softened instruments with a little verb and
// haze"), its approach the machine's and then broken a little: the dry chip as it was, and under it a small room, four
// damped combs in parallel and two all-passes in series (Schroeder's), mixed in low; the room darkened as it rings (a
// one-pole low-pass in each comb), so that the tail is a haze and never a hiss. Only the music goes through it: the
// weather and the foley are the world's own and dry. Its delays are fixed in milliseconds, the same at any rate.
export class AyVerb {
  static readonly combs = [29.7, 37.1, 41.1, 43.7];
  static readonly passes = [5.0, 1.7];
  static readonly feedback = 0.74;
  static readonly damp = 0.45;
  static readonly wet = 0.16;
  private readonly lines: Float32Array[];
  private readonly at: number[];
  private readonly lows: number[];
  private readonly passLines: Float32Array[];
  private readonly passAt: number[];
  constructor(readonly rate: number) {
    this.lines = AyVerb.combs.map(ms => new Float32Array(AyVerb.length(ms, rate)));
    this.at = AyVerb.combs.map(() => 0);
    this.lows = AyVerb.combs.map(() => 0);
    this.passLines = AyVerb.passes.map(ms => new Float32Array(AyVerb.length(ms, rate)));
    this.passAt = AyVerb.passes.map(() => 0);
  }
  static length(ms: number, rate: number): number { return Math.max(1, Math.round(ms * rate / 1000)); }
  // The block, wet mixed under the dry, in place.
  run(io: Float32Array) {
    const fb = AyVerb.feedback, damp = AyVerb.damp, wet = AyVerb.wet;
    for (let i = 0; i < io.length; i++) {
      const dry = io[i]!;
      let sum = 0;
      for (let c = 0; c < this.lines.length; c++) {
        const line = this.lines[c]!, k = this.at[c]!, out = line[k]!;
        this.lows[c] = out * (1 - damp) + this.lows[c]! * damp;
        line[k] = dry + this.lows[c]! * fb;
        this.at[c] = k + 1 === line.length ? 0 : k + 1;
        sum += out;
      }
      let x = sum / this.lines.length;
      for (let a = 0; a < this.passLines.length; a++) {
        const line = this.passLines[a]!, k = this.passAt[a]!, held = line[k]!, y = -0.5 * x + held;
        line[k] = x + 0.5 * y;
        this.passAt[a] = k + 1 === line.length ? 0 : k + 1;
        x = y;
      }
      io[i] = dry + wet * x;
    }
  }
}
