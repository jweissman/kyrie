import { AyChip } from './ay-chip';
import { AyTracker } from './ay-tracker';
import { AyComposer } from './ay-composer';
import type { Mood } from '../../../src/presentation/moods';

// The AY in an audio worklet (the owner, 29 November: emulate the AY-3-8912 at 1.7734 MHz in an AudioWorklet): the
// chip, its tracker and the composer run on the audio thread, the piece drawn from a seed and a mood (AyComposer), the
// tracker writing the chip's registers fifty times a second (the Spectrum's frame), the chip rendering every sample
// between, the piece round again at its end. The page sends only what to play (a seed and a mood, or nothing) and how
// loud. Built to ay.js beside the page (SiteBuild.reader), fetched only once sound is on and asked for.
// The worklet's own globals, read where they are (a worklet's scope has them; nothing else runs this file).
interface Scope {
  sampleRate: number; registerProcessor(name: string, processor: unknown): void;
  AudioWorkletProcessor: new () => { readonly port: MessagePort };
}
const scope = globalThis as unknown as Scope;
interface Asked { play?: { seed: string; mood: Mood } | null; gain?: number }
class AyProcessor extends scope.AudioWorkletProcessor {
  private chip = new AyChip();
  private tracker?: AyTracker;
  private left = 0;
  private gain = 0.6;
  // The mood's own level (musicLevel), so that the moods sit together.
  private level = 1;
  constructor() {
    super();
    this.port.onmessage = this.heard.bind(this);
  }
  private heard(e: MessageEvent<Asked>) {
    if (e.data.gain !== undefined) { this.gain = e.data.gain; }
    if (e.data.play !== undefined) { this.play(e.data.play); }
  }
  private play(asked: { seed: string; mood: Mood } | null) {
    const song = asked ? AyComposer.compose(asked.seed, asked.mood) : undefined;
    if (this.tracker?.song.id === song?.id) { return; }
    this.chip = new AyChip();
    this.tracker = song ? new AyTracker(song) : undefined;
    this.level = asked ? AyComposer.level(asked.mood) : 1;
    this.left = 0;
  }
  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const out = outputs[0]!, first = out[0];
    if (!first) { return true; }
    for (let at = 0; at < first.length;) {
      if (this.left <= 0) { this.frame(); this.left += scope.sampleRate / 50; }
      const n = Math.min(first.length - at, Math.ceil(this.left));
      this.chip.render(first.subarray(at, at + n), scope.sampleRate, this.tracker ? this.gain * this.level : 0);
      at += n; this.left -= n;
    }
    for (let c = 1; c < out.length; c++) { out[c]!.set(first); }
    return true;
  }
  // A frame of the song: its writes, and the next song when it has played through.
  private frame() {
    if (!this.tracker) { return; }
    if (this.tracker.done) { this.tracker = new AyTracker(this.tracker.song); }
    for (const [reg, value] of this.tracker.tick()) { this.chip.write(reg, value); }
  }
}
scope.registerProcessor('ay-3-8912', AyProcessor);
