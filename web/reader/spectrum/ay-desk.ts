import music from '../../../data/generation/tables/music.json';
import { AyChip } from './ay-chip';
import { AyTracker } from './ay-tracker';
import { AyComposer } from './ay-composer';
import { AyAir } from './ay-air';
import { AySafety } from './ay-safety';
import { AyStage } from './ay-stage';
import { AyFoley } from './ay-foley';
import { AyCells, type Line } from './ay-cells';
import { AyVerb } from './ay-verb';
import type { Bed, Cued } from '../../../src/presentation/sound-cues';
import type { Mood } from '../../../src/presentation/moods';
import type { AirLevels, Light, Sky } from '../../../src/presentation/atmosphere';

// The Spectrum's sound desk: everything the worklet sounds (ay-worklet.ts) and the census renders headless
// (test/features/interface/spectrum-audio.pin), so that what is measured is what is heard.
// - The music: a piece from a seed and a mood (AyComposer; a place's, AyCells: sparse plucked cells over a held bed)
//   on its own AY, its tracker writing it fifty times a second; a new mood cross-faded with the last over a second and
//   a half (two pieces sounding a moment), never cut, and the first faded in over as long (a quiet place's silence is
//   a mood too). One place's piece gives way to another's only at its phrase's end (ten seconds at the most), and over
//   three seconds, so that a crossfade never jags (the owner, 30 November, night); a fight comes in at once. A scene's
//   line (AyCells.line: an arrival, a find, a fight won) sounds once over the bed. A touch of verb on the music alone
//   (AyVerb). Each mood at its own level (the musicLevel table), so that the moods sit together.
// - The weather: AyAir on an AY of its own, from the engine's hint.
// - The foley: AyFoley on a third, the place's bed and the moments' effects (SoundCues), heard with the music off.
// - The night thins the music: by night the third voice let go, pitch dark the tune softer too (AyTracker.thin).
// - The guard (AySafety.guard) after every frame's writes, on every chip.
// - The output stage (AyStage): the master gain eased and capped, a gentle low-pass, the peak held at its ceiling.
export interface AyPlay { seed: string; mood: Mood }
export interface AyAirAsk { levels: AirLevels; sky: Sky; light: Light }
export interface AyAsk {
  play?: AyPlay | null; gain?: number; air?: AyAirAsk | null; bed?: Bed | null; cues?: Cued[];
  line?: { kind: Line; key: string } | null;
}
// wait: frames before it begins (a place's piece waiting for the last one's phrase to end); leave: frames before it
// fades; once: a scene's line, gone when played through; seconds: its fade's.
interface Voice {
  id: string; chip: AyChip; readonly tracker: AyTracker; fade: number; to: number; trim: number; mood: Mood;
  wait: number; leave: number; once: boolean; seconds: number;
}
export class AyDesk {
  static readonly fade = 1.5;
  private voices: Voice[] = [];
  private readonly air = new AyAir();
  private readonly verb: AyVerb;
  private lines = new Set<string>();
  // The most a place's piece waits for the last one's phrase to end (frames), and its crossfade's seconds.
  static readonly waits = 10 * 50;
  static readonly phrased = 3;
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
  constructor(readonly rate: number) { this.stage = new AyStage(rate); this.verb = new AyVerb(rate); }
  heard(ask: AyAsk) {
    if (ask.gain !== undefined) { this.gain = Math.max(0, Math.min(AySafety.most, ask.gain)); }
    if (ask.play !== undefined) { this.play(ask.play); }
    if (ask.line) { this.sing(ask.line); }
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
  // The music's voices as they stand, for a census: which piece, whether it waits, leaves, is a line, and its fade.
  get voicing(): { id: string; wait: number; leave: number; once: boolean; to: number; fade: number }[] {
    return this.voices.map(v => ({ id: v.id, wait: v.wait, leave: v.leave, once: v.once, to: v.to, fade: v.fade }));
  }
  // Whether anything sounds, or is still fading.
  get sounding(): boolean {
    return this.voices.length > 0 || this.airAsked || !this.foley.silent || this.stage.gain > 0;
  }
  private play(asked: AyPlay | null) {
    const id = asked ? `${asked.mood}:${asked.seed}` : '';
    const going = this.voices.filter(v => v.to > 0 && !v.once);
    if (going.some(v => v.id === id)) { return; }
    // One place's piece after another's: at the last one's phrase's end, and slowly.
    const phrased = !!asked && going.length > 0 && AyCells.sparse(asked.mood)
      && going.every(v => AyCells.sparse(v.mood));
    const wait = phrased ? Math.min(AyDesk.waits, ...going.map(v => v.tracker.untilPhrase)) : 0;
    for (const v of going) { if (wait) { v.leave = wait; v.seconds = AyDesk.phrased; } else { v.to = 0; } }
    for (const v of this.voices.filter(v => v.wait > 0)) { v.to = 0; v.wait = 0; }
    if (!asked) { return; }
    const song = AyCells.sparse(asked.mood) ? AyCells.compose(asked.seed, asked.mood)
      : AyComposer.compose(asked.seed, asked.mood);
    this.voices.push(this.voice(id, song, asked.mood, { wait, seconds: phrased ? AyDesk.phrased : AyDesk.fade }));
  }
  private voice(id: string, song: ReturnType<typeof AyComposer.compose>, mood: Mood,
    at: { wait: number; seconds: number; once?: boolean }): Voice {
    const tracker = new AyTracker(song);
    tracker.thin = this.thin;
    const trim = AyDesk.trim(mood) * (AyCells.sparse(mood) ? AyCells.gain : 1);
    return { id, chip: new AyChip(), tracker, fade: 0, to: 1, trim, mood, wait: at.wait, leave: 0,
      once: !!at.once, seconds: at.seconds };
  }
  // A scene's line, once, over the place's piece, in its key (none where no place's piece sounds).
  private sing(line: { kind: Line; key: string }) {
    if (this.lines.has(line.key)) { return; }
    this.lines.add(line.key);
    if (this.lines.size > 100) { this.lines.delete(this.lines.values().next().value!); }
    const under = this.voices.find(v => v.to > 0 && !v.once && AyCells.sparse(v.mood));
    if (!under || this.voices.some(v => v.once && v.fade > 0)) { return; }
    const seed = under.id.slice(under.mood.length + 1);
    this.voices.push(this.voice(`line:${line.key}`, AyCells.line(line.kind, seed, under.mood), under.mood,
      { wait: 0, seconds: 0.2, once: true }));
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
      if (v.wait > 0) { v.wait--; continue; }
      if (v.leave > 0 && --v.leave === 0) { v.to = 0; }
      if (v.tracker.done) { if (v.once) { v.to = 0; } else { v.tracker.rewind(); } }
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
    const mix = this.mixed.subarray(0, n), buf = this.scratch.subarray(0, n);
    mix.fill(0);
    for (const v of this.only === 'air' || this.only === 'foley' ? [] : this.voices) {
      if (v.wait > 0) { continue; }
      const step = 1 / (v.seconds * this.rate);
      v.chip.render(buf, this.rate, 1);
      for (let i = 0; i < n; i++) {
        v.fade = v.to > v.fade ? Math.min(v.to, v.fade + step) : Math.max(v.to, v.fade - step);
        mix[i] = mix[i]! + buf[i]! * v.fade * v.trim;
      }
    }
    if (this.voices.length) { this.verb.run(mix); }
    this.voices = this.voices.filter(v => v.to > 0 || v.fade > 0 || v.wait > 0);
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
