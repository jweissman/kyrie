import music from '../../../data/generation/tables/music.json';
import { AyChip } from './ay-chip';
import { AyTracker } from './ay-tracker';
import { AyComposer } from './ay-composer';
import { AyAir } from './ay-air';
import { AySafety } from './ay-safety';
import { AyStage } from './ay-stage';
import { AyFoley } from './ay-foley';
import type { Bed, Cued } from '../../../src/presentation/sound-cues';
import type { Mood } from '../../../src/presentation/moods';
import type { AirLevels, Light, Sky } from '../../../src/presentation/atmosphere';

// The Spectrum's sound desk: everything the worklet sounds (ay-worklet.ts) and the census renders headless
// (test/features/interface/spectrum-audio.pin), so that what is measured is what is heard.
// - The music: a piece from a seed and a mood (AyComposer) on its own AY, its tracker writing it fifty times a second;
//   a new mood cross-faded with the last over a second and a half (two pieces sounding a moment), never cut, and the
//   first faded in over as long (a quiet place's silence is a mood too). Each mood at its own level (the musicLevel
//   table), so that the moods sit together.
// - The weather: AyAir on an AY of its own, from the engine's hint.
// - The foley: AyFoley on a third, the place's bed and the moments' effects (SoundCues), heard with the music off.
// - The night thins the music: by night the third voice let go, pitch dark the tune softer too (AyTracker.thin).
// - The guard (AySafety.guard) after every frame's writes, on every chip.
// - The output stage (AyStage): the master gain eased and capped, a gentle low-pass, the peak held at its ceiling.
export interface AyPlay { seed: string; mood: Mood }
export interface AyAirAsk { levels: AirLevels; sky: Sky; light: Light }
export interface AyAsk { play?: AyPlay | null; gain?: number; air?: AyAirAsk | null; bed?: Bed | null; cues?: Cued[] }
interface Voice { id: string; chip: AyChip; readonly tracker: AyTracker; fade: number; to: number; trim: number }
export class AyDesk {
  static readonly fade = 1.5;
  private voices: Voice[] = [];
  private readonly air = new AyAir();
  private readonly foley = new AyFoley();
  private foleyAsked = false;
  private airAsked = false;
  private thin = 0;
  private gain = AySafety.most;
  private left = 0;
  private readonly stage: AyStage;
  private scratch = new Float32Array(0);
  private mixed = new Float32Array(0);
  private foleyed = new Float32Array(0);
  // How many times the guard had to change a register, for the census.
  guarded = 0;
  // A census's: only the music's voices or only the weather, as they come to the output stage (before it).
  only?: 'music' | 'air' | 'foley';
  constructor(readonly rate: number) { this.stage = new AyStage(rate); }
  heard(ask: AyAsk) {
    if (ask.gain !== undefined) { this.gain = Math.max(0, Math.min(AySafety.most, ask.gain)); }
    if (ask.play !== undefined) { this.play(ask.play); }
    if (ask.bed !== undefined || ask.cues) {
      if (ask.bed !== undefined) { this.foleyAsked = !!ask.bed; }
      this.foley.ask(ask.bed === undefined ? this.foley.asked : ask.bed ?? undefined, ask.cues ?? []);
    }
    if (ask.air !== undefined) {
      this.airAsked = !!ask.air;
      this.air.ask(ask.air?.levels ?? { rain: 0, snow: 0, fog: 0, wind: 0, storm: 0, dark: 0 }, ask.air?.sky ?? 'open');
      this.thin = ask.air?.light === 'pitch' ? 2 : ask.air?.light === 'night' ? 1 : 0;
      for (const v of this.voices) { v.tracker.thin = this.thin; }
    }
  }
  // The weather's own, for a census to hear thunder at once.
  get weather(): AyAir { return this.air; }
  get sounds(): AyFoley { return this.foley; }
  // Whether anything sounds, or is still fading.
  get sounding(): boolean {
    return this.voices.length > 0 || this.airAsked || !this.foley.silent || this.stage.gain > 0;
  }
  private play(asked: AyPlay | null) {
    const id = asked ? `${asked.mood}:${asked.seed}` : '';
    if (this.voices.some(v => v.to > 0 && v.id === id)) { return; }
    for (const v of this.voices) { v.to = 0; }
    if (!asked) { return; }
    const tracker = new AyTracker(AyComposer.compose(asked.seed, asked.mood));
    tracker.thin = this.thin;
    this.voices.push({ id, chip: new AyChip(), tracker, fade: 0, to: 1,
      trim: AyDesk.trim(asked.mood) });
  }
  // A mood's level, from its table (1 where it names none).
  static trim(mood: Mood): number {
    const table = (music as unknown as Record<string, { groups: Record<string, string[]> } | undefined>).musicLevel;
    return Number(table?.groups[mood]?.[0] ?? 1);
  }
  // Samples, the Spectrum's frames written between them.
  render(out: Float32Array) {
    const per = this.rate / 50;
    for (let at = 0; at < out.length;) {
      if (this.left <= 0) { this.frame(); this.left += per; }
      const n = Math.min(out.length - at, Math.ceil(this.left));
      this.block(out.subarray(at, at + n));
      at += n; this.left -= n;
    }
  }
  private frame() {
    for (const v of this.voices) {
      if (v.tracker.done) { v.tracker.rewind(); }
      for (const [reg, value] of v.tracker.tick()) { v.chip.write(reg, value); }
      this.guarded += AySafety.guard(v.chip);
    }
    this.air.tick();
    this.guarded += AySafety.guard(this.air.chip);
    this.foley.tick();
    this.guarded += AySafety.guard(this.foley.chip);
  }
  // A block within a frame: each voice at its fade (moved sample by sample), the weather, the master, the low-pass.
  private block(out: Float32Array) {
    const n = out.length;
    if (this.scratch.length < n) {
      this.scratch = new Float32Array(n * 2); this.mixed = new Float32Array(n * 2);
      this.foleyed = new Float32Array(n * 2);
    }
    const mix = this.mixed.subarray(0, n), buf = this.scratch.subarray(0, n), step = 1 / (AyDesk.fade * this.rate);
    mix.fill(0);
    for (const v of this.only === 'air' ? [] : this.voices) {
      v.chip.render(buf, this.rate, 1);
      for (let i = 0; i < n; i++) {
        v.fade = v.to > v.fade ? Math.min(v.to, v.fade + step) : Math.max(v.to, v.fade - step);
        mix[i] = mix[i]! + buf[i]! * v.fade * v.trim;
      }
    }
    this.voices = this.voices.filter(v => v.to > 0 || v.fade > 0);
    if (this.only === 'music' || this.only === 'foley' || this.air.silent) { buf.fill(0); }
    else { this.air.chip.render(buf, this.rate, 1); }
    const fol = this.foleyed.subarray(0, n);
    if (this.only === 'music' || this.only === 'air' || this.foley.silent) { fol.fill(0); }
    else { this.foley.chip.render(fol, this.rate, 1); }
    if (this.only) { out.set(this.only === 'music' ? mix : this.only === 'air' ? buf : fol); return; }
    const on = this.voices.length || this.airAsked || this.foleyAsked || !this.foley.silent;
    this.stage.run([mix, buf, fol], on ? this.gain : 0, out);
  }
}
