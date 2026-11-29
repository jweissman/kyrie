import { AySafety } from './ay-safety';

// The Spectrum's output stage (AyDesk's, and the census's, so that what is measured is what is heard): the parts
// summed (the music's voices, the weather), the master gain eased toward what is asked (a second from
// silence to the most, and back) and never past AySafety.most, a gentle low-pass at 7 kHz twice over (the 128's own
// output was filtered; it softens the square's edges, so that no sample leaps from the last), and the peak held at
// its ceiling, a last resort the census shows is never reached.
export class AyStage {
  static readonly cutoff = 7000;
  static readonly ramp = 1;
  private level = 0;
  private one = 0;
  private two = 0;
  private readonly a: number;
  private readonly step: number;
  constructor(readonly rate: number) {
    this.a = 1 - Math.exp((-2 * Math.PI * AyStage.cutoff) / rate);
    this.step = AySafety.most / (AyStage.ramp * rate);
  }
  // The master gain now.
  get gain(): number { return this.level; }
  // The parts through the stage into out, the gain moving toward target (capped) sample by sample.
  run(parts: Float32Array[], target: number, out: Float32Array) {
    const to = Math.max(0, Math.min(AySafety.most, target)), a = this.a, step = this.step, n = out.length;
    let one = this.one, two = this.two, level = this.level;
    for (let i = 0; i < n; i++) {
      level = to > level ? Math.min(to, level + step) : Math.max(to, level - step);
      let x = 0;
      for (const p of parts) { x += p[i]!; }
      one += (x * level - one) * a;
      two += (one - two) * a;
      out[i] = Math.max(-AySafety.peak, Math.min(AySafety.peak, two));
    }
    this.one = one; this.two = two; this.level = level;
  }
}
