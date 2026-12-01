import { AyChip } from './ay-chip';
import { AyAir } from './ay-air';
import type { Bed, Cue } from '../../../src/presentation/sound-cues';

// The Spectrum's foley (the owner, 1 December: "a sound bed, sound effects and attack sounds even with 'music' off"):
// an AY of its own, as the 128's TurboSound had a second, written fifty times a second from what the engine says of
// the moment (SoundCues): mostly heard as no music at all.
// - Channel A, the bed, by the place (SoundCues.bed): a fire's soft crackle, a street's murmur, the air of a stone
//   room, water lapping, leaves in a slow breeze, the open's air; low, its texture keyed by the frame's count (never a
//   stream), faded in and out over two seconds as the place changes.
// - Channel B, the bed's events: footsteps passing in a street, a drip far off under the ground; rare and soft.
// - Channel C (and B for a moment, where an effect has two voices), the effects, one after another as they come: a
//   door's low thump, steps, a coin's two small rings, a page's swish; a fight's blow, a hurt, a fall, a miss's
//   whoosh. Each a short program of frames, its first a soft one (no click), held to the safety census as the rest.
export interface AyFrame { tone?: number; tone2?: number; noise?: number; level: number; level2?: number }
export class AyFoley {
  readonly chip = new AyChip();
  private bed?: Bed;
  private fade = 0;
  private frame = 0;
  private playing: AyFrame[] = [];
  private at = 0;
  private readonly queue: Cue[] = [];
  private readonly heard = new Set<string>();
  // The bed's loudest level (of the chip's sixteen), and each bed's noise period and texture.
  static readonly loudest = 8;
  static readonly noises: Record<Bed, number> = { hearth: 15, street: 22, stone: 30, water: 16, leaves: 17, air: 26 };
  static readonly fades = 1 / (2 * 50);
  // Each effect's frames (a fiftieth of a second each): its tone (Hz), a second tone, its noise's period, its levels.
  static readonly effects: Record<Cue, AyFrame[]> = {
    door: AyFoley.program([{ tone: 98, noise: 28, level: 4 }, { tone: 92, noise: 28, level: 7 },
      { tone: 87, level: 7 }, { tone: 82, level: 6 }, { tone: 78, level: 5 }, { tone: 74, level: 4 },
      { tone: 70, level: 3 }, { tone: 68, level: 2 }, { tone: 66, level: 1 }]),
    steps: AyFoley.program([...AyFoley.step(0), ...AyFoley.step(1), ...AyFoley.step(2)]),
    coin: AyFoley.program([{ tone: 1318, level: 3 }, { tone: 1318, level: 6 }, { tone: 1318, tone2: 1975, level: 5,
      level2: 4 }, { tone: 1318, tone2: 1975, level: 4, level2: 6 }, { tone: 1318, tone2: 1975, level: 3, level2: 5 },
    { tone2: 1975, level: 0, level2: 4 }, { tone2: 1975, level: 0, level2: 3 }, { tone2: 1975, level: 0, level2: 2 },
    { tone2: 1975, level: 0, level2: 1 }]),
    page: AyFoley.program([{ noise: 9, level: 2 }, { noise: 10, level: 4 }, { noise: 12, level: 5 },
      { noise: 14, level: 4 }, { noise: 16, level: 3 }, { noise: 18, level: 2 }, { noise: 20, level: 1 }]),
    blow: AyFoley.program([{ tone: 82, noise: 18, level: 6 }, { tone: 78, noise: 20, level: 9 },
      { tone: 73, noise: 24, level: 8 }, { tone: 69, level: 7 }, { tone: 65, level: 5 }, { tone: 62, level: 3 },
      { tone: 60, level: 2 }, { tone: 58, level: 1 }]),
    hurt: AyFoley.program([{ tone: 247, level: 5 }, { tone: 233, level: 8 }, { tone: 220, level: 8 },
      { tone: 196, level: 7 }, { tone: 175, level: 6 }, { tone: 165, level: 5 }, { tone: 147, level: 4 },
      { tone: 139, level: 3 }, { tone: 131, level: 2 }, { tone: 123, level: 1 }]),
    fall: AyFoley.program([{ tone: 65, noise: 30, level: 5 }, { tone: 62, noise: 30, level: 8 },
      ...Array.from({ length: 14 }, (_, i) => ({ tone: 60 - i, level: Math.max(1, 8 - Math.floor(i / 2)) }))]),
    miss: AyFoley.program([{ noise: 22, level: 1 }, { noise: 18, level: 3 }, { noise: 14, level: 4 },
      { noise: 12, level: 4 }, { noise: 14, level: 3 }, { noise: 18, level: 2 }, { noise: 22, level: 1 }]),
  };
  // A footstep: a soft low thump of the noise, three frames, then a pause.
  static step(n: number): AyFrame[] {
    const lift = n % 2 ? 2 : 0;
    return [{ noise: 26 + lift, level: 3 }, { noise: 28 + lift, level: 5 }, { noise: 30 + lift, level: 3 },
      { level: 1 }, ...Array.from({ length: 11 }, () => ({ level: 0 }))];
  }
  static program(frames: AyFrame[]): AyFrame[] { return frames; }
  // What is asked: the place's bed (none for none), and the moments to sound, each once by its key.
  ask(bed: Bed | undefined, cues: readonly { cue: Cue; key: string }[] = []) {
    this.wanted = bed;
    for (const c of cues) {
      if (this.heard.has(c.key)) { continue; }
      this.heard.add(c.key);
      if (this.heard.size > 300) { this.heard.delete(this.heard.values().next().value!); }
      if (this.queue.length < 4) { this.queue.push(c.cue); }
    }
  }
  private wanted?: Bed;
  // The bed asked now.
  get asked(): Bed | undefined { return this.wanted; }
  // Nothing sounding nor coming: its chip need not be run.
  get silent(): boolean { return this.fade <= 0 && !this.wanted && !this.playing.length && !this.queue.length; }
  // One of the Spectrum's frames: the bed eased and textured, the effect under way stepped, the registers written.
  tick() {
    const t = this.frame++;
    // The bed asked faded up; another faded down first, then it in its place.
    if (this.bed !== this.wanted && this.fade <= 0) { this.bed = this.wanted; }
    const up = !!this.bed && this.bed === this.wanted;
    this.fade = Math.max(0, Math.min(1, this.fade + (up ? AyFoley.fades : -AyFoley.fades)));
    const bed = this.bed;
    const a = bed ? Math.round(this.texture(bed, t) * this.fade) : 0;
    const b = bed && this.fade > 0.5 ? this.event(bed, t) : undefined;
    if (!this.playing.length && this.queue.length) { this.playing = AyFoley.effects[this.queue.shift()!]; this.at = 0; }
    const fx = this.playing[this.at];
    if (fx) { this.at++; } else { this.playing = []; }
    const noise = fx?.noise ?? b?.noise ?? (bed ? AyFoley.noises[bed] : 31);
    this.chip.write(6, noise);
    // A: the bed's noise. B: the bed's event, or the effect's second tone. C: the effect.
    const bTone = fx?.tone2 ?? b?.tone, bLevel = fx?.tone2 !== undefined ? fx.level2 ?? 0 : b?.level ?? 0;
    const bNoise = fx?.tone2 === undefined && b?.noise !== undefined;
    if (bTone) { this.period(2, bTone); }
    if (fx?.tone) { this.period(4, fx.tone); }
    const mixer = 0b111111 & ~(a > 0 ? 8 : 0) & ~(bTone && bLevel ? 2 : 0) & ~(bNoise && bLevel ? 16 : 0)
      & ~(fx?.tone && fx.level ? 4 : 0) & ~(fx?.noise && fx.level ? 32 : 0);
    this.chip.write(7, mixer);
    this.chip.write(8, a); this.chip.write(9, bLevel); this.chip.write(10, fx?.level ?? 0);
  }
  private period(low: number, hz: number) {
    const p = AyChip.period(hz);
    this.chip.write(low, p & 255); this.chip.write(low + 1, p >> 8);
  }
  // The bed's level this frame, before its fade: each bed's own slow motion, its small irregularities keyed by the
  // frame's count.
  private texture(bed: Bed, t: number): number {
    const top = AyFoley.loudest, h = AyAir.hash(`${bed}:${t}`) % 1000 / 1000, s = t / 50;
    const wave = AyFoley.wave.bind(AyFoley, s);
    switch (bed) {
      // A low bed of embers, a crackle now and then a level over it.
      case 'hearth': return Math.min(top, 6 + (h < 0.05 ? 1 : 0) + (h < 0.01 ? 1 : 0));
      case 'street': return 4 + Math.round(wave(9.3));
      case 'stone': return 3;
      case 'water': return 5 + Math.round(2 * wave(3.7) * wave(11));
      case 'leaves': return 4 + Math.round(2 * wave(6.1) * wave(2.9));
      case 'air': return 4 + Math.round(2 * wave(8.3));
    }
  }
  // A slow swell from 0 to 1 and back, a period (seconds) round.
  static wave(s: number, period: number): number { return 0.5 + 0.5 * Math.sin((2 * Math.PI * s) / period); }
  // The bed's rare event on channel B this frame: a street's passing footsteps, a drip under the ground.
  private event(bed: Bed, t: number): { tone?: number; noise?: number; level: number } | undefined {
    if (bed === 'street') {
      const cycle = t % 600, steps = cycle < 160 && AyAir.hash(`walker:${Math.floor(t / 600)}`) % 3 !== 0;
      if (!steps) { return undefined; }
      const k = cycle % 20;
      return k < 3 ? { noise: 27 + (k === 1 ? 2 : 0), level: [2, 3, 2][k]! } : undefined;
    }
    if (bed === 'stone') {
      const span = 150, k = t % span, drip = AyAir.hash(`drip:${Math.floor(t / span)}`);
      if (drip % 2) { return undefined; }
      const hz = 900 + (drip >> 3) % 500, fall = [2, 4, 3, 2, 2, 1, 1];
      return k < fall.length ? { tone: hz, level: fall[k]! } : undefined;
    }
    return undefined;
  }
}
