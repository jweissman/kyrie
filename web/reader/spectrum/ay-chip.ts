// The Spectrum 128's sound chip, the General Instrument AY-3-8912, emulated (the owner, 29 November: "a tiny tracker
// and synthbox could really bring this together"): clocked at 1.7734 MHz as the 128 clocks it, its state stepped at an
// eighth of that (the rate its counters move at) and averaged into each sample asked of it. Pure, so that the audio
// worklet runs it (ay-worklet.ts) and a spec runs it headless.
// - Three tone channels: a 12-bit period P (R0 to R5), a square of frequency f = 1,773,400 / (16·P).
// - One noise generator, shared: a 17-bit shift register (bit 0 xor bit 3 fed back) stepped once every 2·Pn of the
//   counters' steps (Pn the 5-bit R6), so f = 1,773,400 / (16·Pn) shifts a second: never fresh random numbers.
// - The mixer, R7: for each channel a tone bit (0, 1, 2) and a noise bit (3, 4, 5), and 0 enables (a channel with both
//   off stands at its level: how the 128's samples were played).
// - Sixteen levels (R8 to R10, the low four bits), from a table measured on a real AY, not a straight line; bit 4 of a
//   level hands the channel to the envelope.
// - One envelope, shared: a 16-bit period E (R11, R12), sixteen steps each of 16·E clocks, the shape R13 (continue,
//   attack, alternate, hold), restarted whenever R13 is written.
// - An output stage: each channel's loudness eased to its register's over a millisecond and a half (a volume written is
//   never a step, so a note begun or let go makes no click), the three channels summed, a third each, rounded by a
//   gentle low-pass at 3 kHz (as the 128's amplifier and its little speaker rounded the squares: the owner, 29
//   November, "a bit harsh and painful -- I wonder if it could be softer"), the steady part taken off (a DC blocker).
export class AyChip {
  static readonly clock = 1_773_400;
  // The counters' rate: the clock divided by eight.
  static readonly step = AyChip.clock / 8;
  // The AY's sixteen output levels, normalized, after Ayumi's table (Peter Sovietov, from a measured chip).
  static readonly levels = [0, 0.00999465934234, 0.0144502937362, 0.0210574502174, 0.0307011520562, 0.0455481803616,
    0.0644998855573, 0.107362478065, 0.126588845655, 0.20498970016, 0.292210269322, 0.372838941024, 0.492530708782,
    0.635324635691, 0.805584802014, 1];
  static frequency(period: number): number { return AyChip.clock / (16 * Math.max(1, period)); }
  // The period nearest a frequency (clamped to the twelve bits).
  static period(frequency: number): number {
    return Math.max(1, Math.min(4095, Math.round(AyChip.clock / (16 * frequency))));
  }
  readonly regs = new Uint8Array(16);
  private readonly count = new Uint16Array(3);
  private readonly tone = new Uint8Array(3);
  private noiseCount = 0;
  private noiseShift = 1;
  private envCount = 0;
  // The envelope's place: its step (0 to 15) in the segment, rising or falling, held where it ends.
  private envStep = 0;
  private envAttack = false;
  private envHeld = false;
  private envLevel = 0;
  private dc = 0;
  private carry = 0;
  // The low-pass's state, and its share a sample at the rate last asked.
  private round = 0;
  private rounding = { rate: 0, share: 1 };
  static readonly rounded = 3000;
  // Each channel's loudness as the output stage has eased it (0 to 1), toward its register's level, or the
  // envelope's whole range where the envelope has it.
  private readonly eased = new Float64Array(3);
  // The easing's share a step of the counters: a time constant of 1.5 ms.
  static readonly ease = 1 - Math.exp(-1 / (AyChip.step * 0.0015));
  write(reg: number, value: number) {
    const masks = [255, 15, 255, 15, 255, 15, 31, 255, 31, 31, 31, 255, 255, 15, 255, 255];
    this.regs[reg & 15] = value & masks[reg & 15]!;
    if ((reg & 15) === 13) { this.restart(); }
  }
  // The envelope begun again by its shape: rising if it attacks, from its first step.
  private restart() {
    this.envAttack = (this.regs[13]! & 4) !== 0;
    this.envStep = 0; this.envHeld = false; this.envCount = 0;
    this.envLevel = this.envAttack ? 0 : 15;
  }
  envelope(): number { return this.envLevel; }
  // One step of the counters, an eighth of the clock.
  tick() {
    const r = this.regs;
    for (let c = 0; c < 3; c++) {
      const period = Math.max(1, r[c * 2]! | (r[c * 2 + 1]! << 8));
      const n = this.count[c]! + 1;
      if (n >= period) { this.count[c] = 0; this.tone[c] = this.tone[c]! ^ 1; } else { this.count[c] = n; }
    }
    if (++this.noiseCount >= 2 * Math.max(1, r[6]!)) {
      this.noiseCount = 0;
      const bit = (this.noiseShift ^ (this.noiseShift >> 3)) & 1;
      this.noiseShift = (this.noiseShift >> 1) | (bit << 16);
    }
    if (++this.envCount >= 2 * Math.max(1, r[11]! | (r[12]! << 8))) { this.envCount = 0; this.envTick(); }
  }
  // The envelope's next step: through its segment, then as its shape says (stop at nothing, hold, or go again, turned
  // about where it alternates).
  envTick() {
    if (this.envHeld) { return; }
    if (++this.envStep < 16) { this.envLevel = this.envAttack ? this.envStep : 15 - this.envStep; return; }
    const shape = this.regs[13]!, cont = (shape & 8) !== 0, alt = (shape & 2) !== 0, hold = (shape & 1) !== 0;
    if (!cont) { this.envHeld = true; this.envLevel = 0; return; }
    if (hold) { this.envHeld = true; this.envLevel = this.final(shape); return; }
    if (alt) { this.envAttack = !this.envAttack; }
    this.envStep = 0;
    this.envLevel = this.envAttack ? 0 : 15;
  }
  // Where a held shape rests: high for decay-then-high (B) and attack-then-high (D), else nothing.
  private final(shape: number): number { return ((shape & 4) !== 0) !== ((shape & 2) !== 0) ? 15 : 0; }
  // The level a channel stands at now (0 to 1), its tone and noise as the mixer lets them through.
  level(c: number): number {
    if (!this.on(c)) { return 0; }
    const v = this.regs[8 + c]!;
    return AyChip.levels[v & 16 ? this.envLevel : v & 15]!;
  }
  // Whether a channel's output is up now, its tone and noise as the mixer lets them through.
  on(c: number): boolean {
    const mix = this.regs[7]!, tone = this.tone[c]! | ((mix >> c) & 1);
    return (tone & ((this.noiseShift & 1) | ((mix >> (c + 3)) & 1))) !== 0;
  }
  // A channel's level through the output stage: its loudness eased toward its register's (or the envelope's whole
  // range), the envelope's step on that where it has it.
  private heard(c: number): number {
    const v = this.regs[8 + c]!, env = (v & 16) !== 0, target = env ? 1 : AyChip.levels[v & 15]!;
    const e = this.eased[c]! + (target - this.eased[c]!) * AyChip.ease;
    this.eased[c] = e;
    return this.on(c) ? e * (env ? AyChip.levels[this.envLevel]! : 1) : 0;
  }
  // Samples at a rate, each the mean of the steps it spans, the three channels summed a third each, the steady part
  // taken off.
  render(out: Float32Array, rate: number, gain = 1) {
    const each = AyChip.step / rate;
    if (this.rounding.rate !== rate) {
      this.rounding = { rate, share: 1 - Math.exp((-2 * Math.PI * AyChip.rounded) / rate) };
    }
    const share = this.rounding.share;
    for (let i = 0; i < out.length; i++) {
      this.carry += each;
      let sum = 0, n = 0;
      while (this.carry >= 1) {
        this.carry -= 1; this.tick(); sum += this.heard(0) + this.heard(1) + this.heard(2); n++;
      }
      this.round += ((n ? sum / (3 * n) : 0) - this.round) * share;
      this.dc += (this.round - this.dc) * 0.0015;
      out[i] = (this.round - this.dc) * gain;
    }
  }
}
