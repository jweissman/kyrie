import { AyChip } from './ay-chip';
import { Atmospheres, type AirLevels, type Sky } from '../../../src/presentation/atmosphere';

// The weather heard (the owner, 29 November, night: "especially with audio we could really make a storm come in or
// night overwhelm you"): a second AY of its own (as the 128's TurboSound had two), only its noise, written fifty times
// a second from the engine's hint (Frame.atmosphere's levels, Atmospheres.levels), eased toward at the engine's rates
// (Atmospheres.toward), so that a storm comes in over two minutes as it is drawn coming in.
// - Rain on channel A: the noise at a bright period, as loud as the rain is thick; under a roof softer and duller,
//   heard on the roof.
// - Wind on channel B: the same noise in slow gusts, its level rising and falling over seconds, never faster.
// - Thunder on channel C, in a storm: a low roll, the noise's period drawn down as it comes, rising over a second and
//   more, held, and falling over three; never a crack (no sharp transient, and no flash with it). The rain two levels
//   under it while it rolls (the darker noise brings the rain forward).
// The noise is one register for all three (the chip has one): rain brightens it, wind and thunder darken it; it moves a
// step a frame, never at once. Every draw (when thunder comes) is keyed by a count, never a stream.
export interface AyRoll { at: number; rise: number; hold: number; fall: number; level: number }
export class AyAir {
  readonly chip = new AyChip();
  private shown: AirLevels = Atmospheres.none;
  private asked: AirLevels = Atmospheres.none;
  private sky?: Sky;
  private frame = 0;
  private noise = 20;
  private rolls = 0;
  private roll?: AyRoll;
  private next = 0;
  // Its loudest levels (of the chip's sixteen) for rain, wind and thunder, in the open; under a roof, rain's less.
  static readonly loudest = { rain: 9, wind: 8, thunder: 6, roofed: 3 };
  // The noise's periods: rain's bright, wind's breath, thunder's low.
  static readonly periods = { rain: 10, roofed: 15, wind: 18, thunder: 27 };
  // Seconds between thunder's rolls, at the least and the most.
  static readonly between = [14, 34] as const;
  // What the hint asks now (a new sky heard at once: a door gone through).
  ask(levels: AirLevels, sky: Sky) {
    if (sky !== this.sky) { this.shown = { ...levels }; this.sky = sky; }
    this.asked = levels;
  }
  get levels(): AirLevels { return this.shown; }
  // Nothing heard, nor coming: its chip need not be run (its channels at nought for half a second, what they last
  // sounded faded through the output stage, and no roll under way).
  get silent(): boolean { return this.hushed >= 25; }
  private hushed = 0;
  // One of the Spectrum's frames: the levels eased, the registers written.
  tick() {
    this.shown = Atmospheres.toward(this.shown, this.asked, 1 / 50);
    const s = this.shown, roofed = this.sky === 'roofed', t = this.frame / 50;
    const rain = Math.round(AyAir.curve(s.rain) * (AyAir.loudest.rain - (roofed ? AyAir.loudest.roofed : 0)));
    const gust = 0.55 + 0.45 * Math.sin((2 * Math.PI * t) / 7.3) * Math.sin((2 * Math.PI * t) / 3.1 + 1);
    const wind = Math.round(AyAir.curve(s.wind * gust) * (AyAir.loudest.wind - (roofed ? AyAir.loudest.roofed : 0)));
    const thunder = this.thunder(s.storm, t), under = thunder > 0 ? Math.min(rain, Math.max(0, rain - 2)) : rain;
    const want = thunder > 0 ? AyAir.periods.thunder : under > 0 ? roofed ? AyAir.periods.roofed : AyAir.periods.rain
      : AyAir.periods.wind;
    this.noise += Math.sign(want - this.noise);
    this.chip.write(6, this.noise);
    this.chip.write(7, 0b000111 | (under ? 0 : 8) | (wind ? 0 : 16) | (thunder ? 0 : 32));
    this.chip.write(8, under); this.chip.write(9, wind); this.chip.write(10, thunder);
    this.hushed = under || wind || thunder ? 0 : this.hushed + 1;
    this.frame++;
  }
  // Thunder's level now: a roll begun when its time comes while the storm is up (louder the fuller the storm), its
  // level eased up over its rise as a curve that starts and ends gently, held, and let down over its fall.
  private thunder(storm: number, t: number): number {
    if (!this.roll && storm >= 0.4 && t >= this.next) {
      const h = AyAir.hash(`roll:${this.rolls++}`);
      this.roll = { at: t, rise: 1.2 + (h % 7) / 10, hold: 0.4 + ((h >> 4) % 5) / 10, fall: 3 + ((h >> 8) % 11) / 10,
        level: Math.round(AyAir.loudest.thunder * Math.min(1, storm) - ((h >> 12) % 3)) };
      this.next = t + this.roll.rise + this.roll.hold + this.roll.fall + AyAir.between[0]
        + ((h >> 16) % (AyAir.between[1] - AyAir.between[0]));
    }
    const r = this.roll;
    if (!r) { return 0; }
    const k = t - r.at;
    const held = r.rise + r.hold;
    const part = k < r.rise ? AyAir.ease(k / r.rise) : k < held ? 1 : 1 - AyAir.ease((k - held) / r.fall);
    if (k >= r.rise + r.hold + r.fall) { this.roll = undefined; return 0; }
    // Eased in loudness, not in the chip's steps (which are 1.5 to 4 dB apart, the top ones the widest): the level
    // whose loudness is nearest the roll's share of its loudest.
    return AyAir.nearest(AyChip.levels[Math.max(0, r.level)]! * part);
  }
  // A share (0 to 1) as a share of the chip's levels, which step by decibels: the first of it heard soon, the last
  // little of it heard as little (a light rain is most of a heavy one's levels, as the ear hears it).
  static curve(x: number): number { const y = 1 - Math.max(0, Math.min(1, x)); return 1 - y * y * y; }
  // The chip's level whose loudness is nearest a loudness (0 to 1).
  static nearest(loudness: number): number {
    let best = 0;
    AyChip.levels.forEach((v, i) => {
      if (Math.abs(v - loudness) < Math.abs(AyChip.levels[best]! - loudness)) { best = i; }
    });
    return best;
  }
  // A half cosine from 0 to 1: begun and ended gently.
  static ease(x: number): number { return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x))); }
  // When the next roll may come, from now (a census's, to hear one at once).
  soon() { this.next = this.frame / 50; }
  static hash(text: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
}
